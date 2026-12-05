"use client";

import { isAxiosError } from "axios";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { ClockIcon, LoginIcon, RetryIcon } from "@/components/ui/icons";
import { cn, getErrorCode } from "@/lib/helpers";
import { useAuthStore } from "@/store/auth.store";

// Umumiy holatlar (dizayn "Umumiy holatlar"): yuklanmoqda (skeleton), bo'sh, xato (internet yo'q),
// sessiya tugadi, akkaunt bloklangan va "Rejada" belgisi. Har bir sahifa shularni ishlatadi

export const Skeleton = ({ className }: { className?: string }) => (
  <span aria-hidden="true" className={cn("block animate-pulse rounded-xl bg-soft", className)} />
);

// Dizayndagi skeleton kartochka: sarlavha, ikki qator, katta blok va oxirgi qator
export const SkeletonCard = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn("flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 sm:p-6", className)}
    >
      <span className="sr-only">{t("states.loading")}</span>
      <Skeleton className="h-6 w-3/5 rounded-full" />
      <Skeleton className="h-4 w-full rounded-full" />
      <Skeleton className="h-4 w-11/12 rounded-full" />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-4 w-4/5 rounded-full" />
    </div>
  );
};

type StateProps = {
  // Dizayndagi katta emoji yoki ikonka
  icon: React.ReactNode;
  title: string;
  text?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
};

// Markazdagi holat kartasi: ikonka, sarlavha, izoh va tugma
export const StateCard = ({ icon, title, text, action, className }: StateProps) => (
  <div
    className={cn(
      "flex min-w-0 flex-col items-center gap-2.5 rounded-3xl border border-line bg-white px-4 py-10 text-center sm:px-6 lg:py-14",
      className,
    )}
  >
    <span className="flex min-h-12 items-center justify-center text-[40px] leading-none lg:text-[44px]" aria-hidden="true">
      {icon}
    </span>
    <b className="text-base leading-snug font-extrabold wrap-break-word text-ink sm:text-lg">{title}</b>
    {text && <p className="m-0 max-w-md text-sm leading-relaxed text-muted">{text}</p>}
    {action && <div className="flex flex-wrap justify-center gap-3 pt-2">{action}</div>}
  </div>
);

export const stateBtn =
  "btn-hover flex h-11 items-center justify-center gap-2 rounded-2xl bg-navy px-5 text-sm font-extrabold text-white no-underline disabled:opacity-60";
export const stateBtnLight =
  "flex h-11 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-5 text-sm font-extrabold text-ink no-underline hover:border-navy disabled:opacity-60";

// Bo'sh ro'yxat ("Hali xato qilmadingiz 🎉")
export const EmptyState = ({ icon = "🎉", ...props }: Omit<StateProps, "icon"> & { icon?: React.ReactNode }) => (
  <StateCard icon={icon} {...props} />
);

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

const useOnline = () =>
  useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

// Yuklash xatosi: tarmoq yo'q bo'lsa "Internet yo'q", aks holda umumiy matn + "Qayta urinish"
export const ErrorState = ({
  title,
  text,
  onRetry,
  offline,
  className,
}: {
  title?: string;
  text?: string;
  onRetry?: () => void;
  // Majburan "Internet yo'q" ko'rinishi (masalan, javob umuman kelmagan)
  offline?: boolean;
  className?: string;
}) => {
  const { t } = useTranslation();
  const online = useOnline();
  const noNet = offline || !online;
  return (
    <StateCard
      className={className}
      icon={noNet ? "📡" : "⚠️"}
      title={title ?? (noNet ? t("states.offlineTitle") : t("states.errorTitle"))}
      text={text ?? (noNet ? t("states.offlineText") : t("states.errorText"))}
      action={
        onRetry && (
          <button type="button" onClick={onRetry} className={stateBtnLight}>
            <RetryIcon size={16} />
            {t("states.retry")}
          </button>
        )
      }
    />
  );
};

// Sessiya tugadi (401, token yangilanmadi) → kirish sahifasi
export const SessionExpired = ({ className, text }: { className?: string; text?: string }) => {
  const { t } = useTranslation();
  const openLogin = useAuthStore((s) => s.openLogin);
  return (
    <StateCard
      className={className}
      icon="🔐"
      title={t("states.sessionTitle")}
      text={text ?? t("states.sessionText")}
      action={
        <button type="button" onClick={() => openLogin()} className={stateBtn}>
          <LoginIcon size={16} />
          {t("states.sessionButton")}
        </button>
      }
    />
  );
};

// 403 ACCOUNT_BLOCKED
export const BlockedAccount = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  return <StateCard className={className} icon="⛔" title={t("states.blockedTitle")} text={t("states.blockedText")} />;
};

// So'rov xatosini kod bo'yicha to'g'ri holatga aylantiradi: 401 → sessiya tugadi, ACCOUNT_BLOCKED → bloklangan,
// 404 → topilmadi, javob kelmagan → internet yo'q, qolgani — umumiy xato
export const QueryError = ({
  error,
  onRetry,
  notFoundTitle,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  notFoundTitle?: string;
  className?: string;
}) => {
  const { t } = useTranslation();
  const code = getErrorCode(error);
  if (code === "UNAUTHORIZED" || code === "LOGIN_REQUIRED") return <SessionExpired className={className} />;
  if (code === "ACCOUNT_BLOCKED") return <BlockedAccount className={className} />;
  if (code === "NOT_FOUND")
    return <StateCard className={className} icon="🔎" title={notFoundTitle ?? t("states.notFoundTitle")} />;
  const offline = isAxiosError(error) && !error.response;
  return <ErrorState className={className} offline={offline} onRetry={onRetry} />;
};

// 🕓 "Rejada" — backendda hali yo'q bo'lim (dizayn ko'rsatiladi, ma'lumot soxtalashtirilmaydi)
export const PlannedBadge = ({ className, label }: { className?: string; label?: string }) => {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        "inline-flex flex-none items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-violet-700",
        className,
      )}
    >
      <ClockIcon size={13} />
      {label ?? t("states.planned")}
    </span>
  );
};
