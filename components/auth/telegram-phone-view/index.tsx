"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { RetryIcon, TelegramIcon } from "@/components/ui/icons";
import { notifyApiError } from "@/generics/notification";
import { getErrorCode } from "@/lib/helpers";
import { getWebApp } from "@/lib/telegram";
import { telegramStatus } from "@/request/auth";
import { completeAuth } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { telegramBtn } from "../styles";

const POLL_MS = 1500;

type Phase = "ask" | "waiting" | "denied" | "expired";

// Mini App, yangi foydalanuvchi (phone_required): "Raqamingizni ulashing" → WebApp.requestContact.
// Raqam botga xabar bo'lib boradi va server o'zi tasdiqlaydi; sayt status'ni so'rab password_required ni kutadi
export const TelegramPhoneView = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.phoneToken);
  const [phase, setPhase] = useState<Phase>("ask");

  const share = () => {
    const app = getWebApp();
    if (!app) return;
    app.requestContact((ok) => setPhase(ok ? "waiting" : "denied"));
  };

  useEffect(() => {
    if (phase !== "waiting" || !token) return;
    let stopped = false;
    const tick = async () => {
      try {
        const res = await telegramStatus(token);
        if (stopped) return;
        if (res.status === "pending") return;
        stopped = true;
        if (res.status === "password_required") {
          useAuthStore.getState().askTelegramPassword({ token, isNew: res.isNew, firstName: res.firstName, phone: res.phone });
        } else if (res.status === "confirmed") {
          completeAuth(queryClient, res);
        } else {
          setPhase(res.status === "rejected" ? "denied" : "expired");
        }
      } catch (error) {
        if (stopped || !getErrorCode(error)) return;
        stopped = true;
        notifyApiError(error);
        setPhase("expired");
      }
    };
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [phase, token, queryClient]);

  if (phase === "expired") {
    return (
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <p className="m-0 text-[15px] leading-relaxed text-slate">{t("auth.telegram.expired")}</p>
        <button
          type="button"
          onClick={() => useAuthStore.getState().miniAppAuth?.()}
          className={telegramBtn}
        >
          <RetryIcon size={20} />
          {t("auth.telegram.retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-[#229ED9]/10 text-[#229ED9]">
        <TelegramIcon size={32} />
      </span>
      {phase === "denied" && (
        <p role="alert" className="m-0 rounded-2xl bg-bad-bg px-4 py-3 text-[15px] leading-relaxed font-semibold text-bad-text">
          {t("auth.miniApp.phoneDenied")}
        </p>
      )}
      {phase === "waiting" ? (
        <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
          <span className="size-2 animate-pulse rounded-full bg-[#229ED9]" />
          {t("auth.telegram.waiting")}
        </span>
      ) : (
        <button
          type="button"
          onClick={share}
          className={telegramBtn}
        >
          <TelegramIcon size={20} />
          {t("auth.miniApp.shareButton")}
        </button>
      )}
    </div>
  );
};
