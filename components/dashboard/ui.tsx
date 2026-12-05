"use client";

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ClockIcon, RetryIcon, XIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";

// Ilova sahifalaridagi umumiy bo'laklar: oq karta, "Rejada" belgisi, xato bloki, modal oyna

export const Card = ({
  children,
  className,
  as: Tag = "section",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "section" | "div" | "article" }) => (
  <Tag className={cn("rounded-3xl border border-line bg-white p-5 sm:p-5", className)} {...props}>
    {children}
  </Tag>
);

// 🕓 Backendda hali yo'q (rejada) — dizayn ko'rsatiladi, ma'lumot o'ylab topilmaydi
export const PlannedBadge = ({ label, className }: { label?: string; className?: string }) => {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        "inline-flex flex-none items-center gap-1 rounded-full bg-[#EFEAFE] px-2.5 py-1 text-xs font-extrabold text-[#6D3FD9]",
        className,
      )}
    >
      <ClockIcon size={13} strokeWidth={2.4} />
      {label ?? t("dash.planned")}
    </span>
  );
};

export const Skeleton = ({ className }: { className?: string }) => (
  <span aria-hidden="true" className={cn("block animate-pulse rounded-3xl bg-soft", className)} />
);

// So'rov xatosi: matn + "Qayta urinish"
export const ErrorBox = ({ text, onRetry, className }: { text: string; onRetry: () => void; className?: string }) => {
  const { t } = useTranslation();
  return (
    <div role="alert" className={cn("flex flex-col items-start gap-3 rounded-3xl border border-line bg-white p-5 sm:p-5", className)}>
      <p className="m-0 text-sm text-muted">{text}</p>
      <button
        type="button"
        onClick={onRetry}
        className="btn-hover flex h-10 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white"
      >
        <RetryIcon size={16} />
        {t("common.retry")}
      </button>
    </div>
  );
};

// Markazdagi oyna (mobilda pastdan chiqadi). Esc va fon bosilganda yopiladi (locked bo'lmasa)
export const Modal = ({
  titleId,
  title,
  onClose,
  locked,
  children,
  className,
}: {
  titleId: string;
  title?: React.ReactNode;
  onClose: () => void;
  locked?: boolean;
  children: React.ReactNode;
  className?: string;
}) => {
  const { t } = useTranslation();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !locked && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, locked]);

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-navy/55 sm:items-center sm:p-4"
      onClick={() => !locked && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative flex max-h-[92dvh] w-full max-w-120 animate-sheet-up flex-col gap-5 overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(24px,env(safe-area-inset-bottom))] text-ink shadow-float sm:animate-fade-in sm:rounded-3xl sm:p-6",
          className,
        )}
      >
        {title && (
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="m-0 text-xl leading-tight font-extrabold tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={locked}
              aria-label={t("common.close")}
              className="-mt-1 -mr-2 flex size-10 flex-none items-center justify-center rounded-xl text-muted hover:bg-bg disabled:opacity-50"
            >
              <XIcon size={22} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
