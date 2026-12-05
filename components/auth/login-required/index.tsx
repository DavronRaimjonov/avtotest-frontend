"use client";

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { PhoneIcon, TelegramIcon, UserIcon, XIcon } from "@/components/ui/icons";
import { useAuthStore } from "@/store/auth.store";
import { useLoginRequiredStore } from "@/store/login-required.store";

// "Kirish kerak" oynasi (dizayn 29). Sahifaga qo'yiladi; ochish — requireLogin(reason, afterLogin)
export const LoginRequiredDialog = () => {
  const mount = useLoginRequiredStore((s) => s.mount);
  const open = useLoginRequiredStore((s) => s.open);
  useEffect(() => mount(), [mount]);
  // Sahifadan chiqilganda ochiq qolmasin
  useEffect(() => () => useLoginRequiredStore.getState().close(), []);
  if (!open) return null;
  return <Dialog />;
};

const Dialog = () => {
  const { t } = useTranslation();
  const reason = useLoginRequiredStore((s) => s.reason);
  const close = useLoginRequiredStore((s) => s.close);
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    primaryRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [close]);

  const login = (view?: "telegram") => {
    const { afterLogin } = useLoginRequiredStore.getState();
    close();
    useAuthStore.getState().openLogin(afterLogin ?? undefined, view);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-navy/60 p-4 sm:items-center"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-required-title"
        aria-describedby="login-required-text"
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-full w-full max-w-110 flex-col gap-4 overflow-y-auto rounded-3xl bg-white p-5 text-ink shadow-float sm:p-7"
      >
        <button
          type="button"
          onClick={close}
          aria-label={t("common.close")}
          className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-xl text-muted hover:bg-bg focus-visible:outline-2 focus-visible:outline-navy"
        >
          <XIcon size={18} />
        </button>
        <span className="flex size-12 items-center justify-center rounded-2xl bg-tint-blue text-navy-2">
          <UserIcon size={24} />
        </span>
        <div className="flex flex-col gap-2 pr-8">
          <h2 id="login-required-title" className="m-0 text-xl font-extrabold tracking-tight">
            {t("loginRequired.title")}
          </h2>
          <p id="login-required-text" className="m-0 text-sm leading-relaxed text-slate">
            {t(`loginRequired.reasons.${reason}`)}
          </p>
        </div>
        <button
          ref={primaryRef}
          type="button"
          onClick={() => login("telegram")}
          className="btn-hover flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#229ED9] px-4 text-sm font-extrabold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          <TelegramIcon size={18} />
          {t("loginRequired.telegram")}
        </button>
        <button
          type="button"
          onClick={() => login()}
          className="-mt-1 flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-center text-sm font-bold text-navy-2 hover:bg-bg focus-visible:outline-2 focus-visible:outline-navy"
        >
          <PhoneIcon size={16} />
          {t("loginRequired.phone")}
        </button>
      </div>
    </div>
  );
};
