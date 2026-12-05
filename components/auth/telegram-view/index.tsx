"use client";

import { useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TelegramStart } from "@/@types";
import { RetryIcon, TelegramIcon } from "@/components/ui/icons";
import { notify, notifyApiError } from "@/generics/notification";
import { currentLang } from "@/i18n";
import { cn, formatTime, getErrorCode } from "@/lib/helpers";
import { QUERY_KEYS } from "@/lib/query-keys";
import { telegramStart, telegramStatus } from "@/request/auth";
import { completeAuth } from "@/request/mutation";
import { linkTelegram } from "@/request/user";
import { useAuthStore } from "@/store/auth.store";
import { telegramBtn } from "../styles";

const POLL_MS = 2000;

// QR kutubxonasi faqat kompyuterda, Telegram bosqichida kerak — alohida chunk. Yuklanguncha shu o'lchamdagi joy
const QRCodeSVG = dynamic(() => import("qrcode.react").then((m) => m.QRCodeSVG), {
  ssr: false,
  loading: () => <span aria-hidden="true" className="block size-44 animate-pulse rounded-xl bg-soft" />,
});

type Phase = "loading" | "pending" | "rejected" | "expired";

// Telefon/planshet: botni darhol ochamiz; kompyuterda QR kod (telefon kamerasi bilan)
const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

// Telegram orqali kirish (purpose="login") yoki profilga ulash ("link"). API-app.md 2.1.
// start → ekranda 2 xonali raqam + bot havolasi / QR → har 2 soniyada status →
// confirmed (tokenlar) / password_required ("Parol yarating" → telegram/complete) / linked
export const TelegramView = ({ purpose }: { purpose: "login" | "link" }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const setView = useAuthStore((s) => s.setView);
  const [req, setReq] = useState<TelegramStart | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [now, setNow] = useState(() => Date.now());
  // Oyna faqat brauzerda ochiladi — hydration muammosi yo'q
  const [touch] = useState(isTouch);
  const started = useRef(false);

  const start = useCallback(async () => {
    setPhase("loading");
    setReq(null);
    try {
      const res = purpose === "login" ? await telegramStart(currentLang()) : await linkTelegram();
      setReq(res);
      setPhase("pending");
      setNow(Date.now());
      // Mobilda bot yangi oynada ochiladi (brauzer bloklasa — "Telegram'ni ochish" tugmasi bor)
      if (touch) window.open(res.botUrl, "_blank", "noopener");
    } catch (error) {
      // Serverda bot sozlanmagan — tugma yashiriladi, oddiy kirishga qaytamiz
      if (getErrorCode(error) === "TELEGRAM_AUTH_DISABLED") useAuthStore.getState().setTelegramOff();
      notifyApiError(error);
      if (purpose === "login") setView("login");
      else useAuthStore.getState().closeLogin();
    }
  }, [purpose, setView, touch]);

  useEffect(() => {
    // Ochilganda bir marta so'rov yaratiladi (StrictMode'dagi ikkinchi chaqiruvda ham)
    if (started.current) return;
    started.current = true;
    void start();
  }, [start]);

  // Holatni kutish: har 2 soniyada so'raladi, yakuniy holatda to'xtaydi
  useEffect(() => {
    if (phase !== "pending" || !req) return;
    let stopped = false;
    const tick = async () => {
      setNow(Date.now());
      try {
        const res = await telegramStatus(req.token);
        if (stopped) return;
        switch (res.status) {
          case "pending":
            return;
          case "password_required":
            // Yangi ro'yxatdan o'tgan (yoki parolsiz akkaunt): token parol yaratilgandan keyin beriladi
            stopped = true;
            useAuthStore
              .getState()
              .askTelegramPassword({ token: req.token, isNew: res.isNew, firstName: res.firstName, phone: res.phone });
            return;
          case "confirmed":
            stopped = true;
            completeAuth(queryClient, res);
            return;
          case "linked":
            stopped = true;
            queryClient.setQueryData(QUERY_KEYS.me, res.user);
            notify(t("profile.telegram.linked"));
            useAuthStore.getState().closeLogin();
            return;
          case "used":
            // Tokenlarni boshqa tab olgan — bu yerda kutish ma'nosiz
            stopped = true;
            setPhase("expired");
            return;
          default:
            stopped = true;
            setPhase(res.status);
        }
      } catch (error) {
        if (stopped) return;
        // Tarmoq uzilishi — keyingi urinishda davom etadi; 404 / bloklangan — to'xtaymiz
        if (getErrorCode(error)) {
          stopped = true;
          notifyApiError(error);
          setPhase("expired");
        }
      }
    };
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [phase, req, queryClient, t]);

  // Teskari sanoq har soniyada yangilansin (so'rov — har 2 soniyada)
  useEffect(() => {
    if (phase !== "pending") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Kutish qatori yoki yakuniy holat (muddati tugadi / rad etildi) — dizayndagidek kod ostida
  const failed = phase === "rejected" || phase === "expired";

  if (!req) {
    return (
      <div className="flex flex-col gap-5" role="status" aria-busy="true">
        <span className="sr-only">{t("states.loading")}</span>
        <div className="flex gap-6">
          <span className="size-36 animate-pulse rounded-3xl bg-soft lg:size-52" />
          <span className="size-36 animate-pulse rounded-3xl bg-soft max-sm:hidden lg:size-52" />
        </div>
        <span className="h-14 animate-pulse rounded-2xl bg-soft lg:h-16" />
      </div>
    );
  }

  const left = Math.max(0, (new Date(req.expiresAt).getTime() - now) / 1000);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-6">
        <b
          aria-label={t("loginUi.codeLabel", { code: req.code })}
          className={cn(
            "flex size-36 items-center justify-center rounded-3xl bg-navy text-5xl leading-none font-extrabold tracking-wider text-accent tabular-nums lg:size-52 lg:text-6xl",
            failed && "opacity-40",
          )}
        >
          {String(req.code).padStart(2, "0")}
        </b>
        {/* Kompyuterda QR (telefon kamerasi bilan), mobilda bot darhol ochiladi */}
        {!touch && (
          <span className={cn("rounded-3xl bg-white p-3", failed && "opacity-40")}>
            <QRCodeSVG value={req.botUrl} size={176} marginSize={0} fgColor="#0e1a3a" title={t("auth.telegram.scanQr")} />
          </span>
        )}
      </div>

      <p className="m-0 text-sm leading-relaxed text-muted lg:text-[15px]">{t("loginUi.qrHint")}</p>

      {failed ? (
        <div role="alert" className="flex flex-col gap-3">
          <p
            className={cn(
              "m-0 rounded-2xl px-4 py-3 text-[15px] font-semibold",
              phase === "expired" ? "bg-warn-bg text-warn-text" : "bg-bad-bg text-bad-text",
            )}
          >
            {phase === "expired" ? t("loginUi.expired") : t("loginUi.rejected")}
          </p>
          <button type="button" onClick={start} className={telegramBtn}>
            <RetryIcon size={20} />
            {t("loginUi.retry")}
          </button>
        </div>
      ) : (
        <>
          <a href={req.botUrl} target="_blank" rel="noopener noreferrer" className={telegramBtn}>
            <TelegramIcon size={22} />
            {t("auth.telegram.openApp")}
          </a>
          <div role="status" className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-[15px] font-semibold text-ink">
            <span className="size-6 flex-none animate-spin rounded-full border-[3px] border-line border-t-[#229ED9]" aria-hidden="true" />
            <span className="flex-1">{t("loginUi.waiting")}</span>
            <span className="font-bold text-muted tabular-nums" aria-label={t("loginUi.timeLeft")}>
              {formatTime(left)}
            </span>
          </div>
        </>
      )}
    </div>
  );
};
