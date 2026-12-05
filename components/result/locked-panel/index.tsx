"use client";

import { useTranslation } from "react-i18next";
import { ArrowRightIcon, LockIcon, LoginIcon } from "@/components/ui/icons";
import { useRouter } from "@/hooks/useRouter";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";

// Izoh o'rnidagi chiziqli xira blok: mehmon — "Izohlarni ko'rish uchun kiring" (kirish sahifasi),
// tarifsiz — "Izohlar tarif bilan ochiladi (Standart+)" (tariflar sahifasi)
export const LockedPanel = ({ compact, className }: { compact?: boolean; className?: string }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openLogin = useAuthStore((s) => s.openLogin);

  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-3 rounded-2xl border border-dashed border-pale bg-[repeating-linear-gradient(135deg,var(--color-bg)_0_14px,var(--color-soft)_14px_28px)] p-3 sm:gap-x-4 sm:px-5 sm:py-4",
        className,
      )}
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-white text-ink">
        <LockIcon size={18} />
      </span>
      <span className="min-w-0 flex-[1_1_140px] text-sm font-semibold text-slate">
        {t(hasSession ? (compact ? "resultUi.lockedPlanShort" : "resultUi.lockedPlan") : "resultUi.lockedGuest")}
      </span>
      <button
        type="button"
        onClick={() => (hasSession ? router.push(ROUTES.pricing) : openLogin())}
        className="flex h-10 flex-none items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:bg-navy-2 max-[359px]:w-full"
      >
        {hasSession ? <ArrowRightIcon size={16} /> : <LoginIcon size={16} />}
        {hasSession ? (compact ? t("resultUi.unlock") : t("paywall.cta")) : t("common.login")}
      </button>
    </div>
  );
};
