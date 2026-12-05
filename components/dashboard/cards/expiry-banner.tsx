"use client";

import { useTranslation } from "react-i18next";
import { planName } from "@/components/billing/utils";
import { CrownIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useAccess } from "@/hooks/useAccess";
import { PLAN_EXPIRY_WARN_DAYS } from "@/lib/constants";
import { daysLeft } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { dayMonth } from "./shared";

// ⏳ "Pro tarifingiz 3 kundan keyin (28.11) tugaydi" + "Uzaytirish" — oxirgi kirish kunigacha ≤ 3 kun qolganda
export const ExpiryBanner = () => {
  const { t } = useTranslation();
  const { access } = useAccess();
  const current = access?.current;
  if (!current) return null;
  const until = access.accessUntil ?? current.expiresAt;
  const left = daysLeft(until);
  if (left > PLAN_EXPIRY_WARN_DAYS) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-accent/50 bg-tint-yellow px-5 py-3.5 sm:px-6">
      <span className="min-w-0 flex-1 text-sm font-semibold text-tint-yellow-fg">
        <span aria-hidden="true">⏳ </span>
        {left === 0
          ? t("dash.expiryToday", { plan: planName(current) })
          : t("dash.expiry", { plan: planName(current), count: left, date: dayMonth(until) })}
      </span>
      <Link
        href={ROUTES.pricing}
        className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-6 text-sm font-bold text-white no-underline max-sm:w-full"
      >
        <CrownIcon size={18} />
        {t("dash.extend")}
      </Link>
    </div>
  );
};

/* ---------------- Imtihonga tayyorlik + "Bugun nima qilish kerak" ---------------- */
