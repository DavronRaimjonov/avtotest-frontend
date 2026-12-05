"use client";

import { useTranslation } from "react-i18next";
import { planName } from "@/components/billing/utils";
import { Card, Skeleton } from "@/components/dashboard/ui";
import { CrownIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useAccess } from "@/hooks/useAccess";
import { PLAN_EXPIRY_WARN_DAYS } from "@/lib/constants";
import { cn, daysLeft, formatDate } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";

// Tarifim: hozirgi tarif, tugash sanasi, qolgan kunlar, navbatdagi davr ("keyin: Standart, 08.01.2027 gacha"), "Uzaytirish".
// Tarif yo'q — "Sizda tarif yo'q" + "Tariflarni ko'rish"
export const PlanCard = () => {
  const { t } = useTranslation();
  const { access, isLoading, isError, refetch } = useAccess();

  if (isLoading) return <Skeleton className="h-52" />;

  const current = access?.current;
  const left = current ? daysLeft(current.expiresAt) : 0;
  const next = access?.upcoming[0];

  return (
    <Card className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-base font-extrabold sm:text-lg">{t("settings.myPlan")}</h2>
        <Link
          href={ROUTES.pricing}
          className="btn-hover flex h-10 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-extrabold text-white no-underline"
        >
          <CrownIcon size={16} />
          {current ? t("dash.extend") : t("shell.getPlan")}
        </Link>
      </div>

      {isError ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted">{t("settings.planError")}</span>
          <button type="button" onClick={() => refetch()} className="text-sm font-bold text-navy-2 underline">
            {t("common.retry")}
          </button>
        </div>
      ) : current ? (
        <div className="flex items-center gap-4 rounded-2xl bg-navy px-4 py-3.5 text-white sm:px-5">
          <span className="flex-none rounded-full bg-accent px-2.5 py-1 text-xs font-extrabold text-navy uppercase">
            {planName(current)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <b className="text-base font-extrabold sm:text-lg">{t("account.until", { date: formatDate(current.expiresAt) })}</b>
            <span className={cn("text-xs sm:text-[13px]", left <= PLAN_EXPIRY_WARN_DAYS ? "text-accent" : "text-pale")}>
              {t("profile.daysLeft", { count: left })}
              {next && <> · {t("settings.nextPeriod", { plan: planName(next), date: formatDate(next.expiresAt) })}</>}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1 rounded-2xl bg-bg px-5 py-4">
          <b className="text-base font-extrabold">{t("account.noPlan")}</b>
          <span className="text-sm leading-relaxed text-muted">{t("profile.noPlanText")}</span>
        </div>
      )}
    </Card>
  );
};
