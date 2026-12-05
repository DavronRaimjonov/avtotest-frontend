"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Plan } from "@/@types";
import { ErrorBox, Skeleton } from "@/components/dashboard/ui";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { CheckIcon, ClockIcon, CrownIcon, InfoIcon, ShieldCheckIcon, XIcon } from "@/components/ui/icons";
import { useAccess } from "@/hooks/useAccess";
import { usePlansQuery } from "@/hooks/useQuery";
import { PLAN_EXPIRY_WARN_DAYS, PLAN_FEATURES, PLAN_QUERY_PARAM } from "@/lib/constants";
import { cn, daysLeft, formatDate } from "@/lib/helpers";
import { useAuthStore } from "@/store/auth.store";
import { planName, priceNumber } from "../utils";
import { PaymentMethodModal } from "./payment-method";

// /pricing — tariflar GET /plans dan (narx va tarkibni admin o'zgartiradi). "Sotib olish": mehmonga avval kirish,
// keyin to'lov usuli oynasi → POST /orders → Click / Payme sahifasi. ?plan=<id> — oyna darhol ochiladi.
// Kompyuterda 3 karta yonma-yon, telefonda ixcham kartalar (ommabopi birinchi)
export const Pricing = () => {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openLogin = useAuthStore((s) => s.openLogin);
  const { data, isPending, isError, refetch } = usePlansQuery();
  const { access } = useAccess();
  // undefined — hali tanlanmagan: ?plan=2 bilan kelinganda (kirgan bo'lsa) to'lov oynasi darhol ochiladi.
  // null — foydalanuvchi oynani yopdi
  const [chosenId, setChosenId] = useState<number | null>();
  const planParam = Number(searchParams.get(PLAN_QUERY_PARAM)) || null;
  const selectedId = chosenId === undefined ? (hasSession ? planParam : null) : chosenId;

  const choose = (plan: Plan) => {
    if (hasSession) setChosenId(plan.id);
    else openLogin(() => setChosenId(plan.id));
  };

  const selected = data?.items.find((p) => p.id === selectedId && !p.comingSoon);
  const current = access?.current;
  const until = current ? (access.accessUntil ?? current.expiresAt) : null;
  const left = until ? daysLeft(until) : null;
  const canBuy = !!data && data.providers.length > 0;
  // Telefonda ommabop tarif birinchi
  const mobileOrder = data ? [...data.items].sort((a, b) => Number(b.isPopular) - Number(a.isPopular)) : [];

  return (
    <PageContainer>
      <PageHeader title={t("pricing.title")} subtitle={t("billingUi.subtitle")} />

      {current && until ? (
        <p
          className={cn(
            "m-0 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[13px] font-semibold sm:text-sm",
            left !== null && left <= PLAN_EXPIRY_WARN_DAYS ? "bg-warn-bg text-warn-text" : "bg-ok-bg text-ok-text",
          )}
        >
          <InfoIcon size={16} className="mt-0.5 flex-none" />
          <span className="min-w-0">
            {t("pricing.activeBanner", { plan: planName(current), date: formatDate(until) })}. {t("billingUi.queueInfo")}
          </span>
        </p>
      ) : (
        <p className="m-0 flex items-start gap-2.5 rounded-2xl bg-tint-blue px-4 py-3 text-sm font-semibold text-navy-2 max-lg:hidden">
          <InfoIcon size={16} className="mt-0.5 flex-none" />
          {t("billingUi.queueInfo")}
        </p>
      )}

      {isPending ? (
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64 lg:h-140" />
          ))}
        </div>
      ) : isError ? (
        <ErrorBox text={t("pricing.loadError")} onRetry={() => refetch()} />
      ) : !data.items.length ? (
        <p className="m-0 rounded-3xl border border-line bg-white p-6 text-muted">{t("billingUi.noPlans")}</p>
      ) : (
        <>
          <div className="hidden items-stretch gap-4 pt-3 lg:grid lg:grid-cols-3 xl:gap-5">
            {data.items.map((plan) => (
              <PlanCard key={plan.id} plan={plan} active={current?.planCode === plan.code} canBuy={canBuy} onChoose={() => choose(plan)} />
            ))}
          </div>
          <div className="flex flex-col gap-3 lg:hidden">
            {mobileOrder.map((plan) => (
              <PlanCardCompact
                key={plan.id}
                plan={plan}
                active={current?.planCode === plan.code}
                canBuy={canBuy}
                onChoose={() => choose(plan)}
              />
            ))}
          </div>
        </>
      )}

      <p className={cn("m-0 flex items-start justify-center gap-2 text-center text-[13px] text-muted", canBuy && "max-lg:hidden")}>
        <ShieldCheckIcon size={16} className="mt-px flex-none text-navy-2" />
        {data && !canBuy ? t("pricing.paymentsOff") : t("pricing.footer")}
      </p>

      {selected && data && <PaymentMethodModal plan={selected} providers={data.providers} onClose={() => setChosenId(null)} />}
    </PageContainer>
  );
};

type CardProps = { plan: Plan; active: boolean; canBuy: boolean; onChoose: () => void };

// Narx: katta raqam + kichik "so'm"
const Price = ({ amount, className }: { amount: number; className?: string }) => {
  const { t } = useTranslation();
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-1.5 gap-y-1", className)}>
      <b className="font-extrabold tracking-tight">{priceNumber(amount)}</b>
      <span className="text-base font-semibold text-muted">{t("pricing.currency")}</span>
    </span>
  );
};

const BuyButton = ({ plan, canBuy, onChoose, className }: CardProps & { className?: string }) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onChoose}
      disabled={plan.comingSoon || !canBuy}
      className={cn(
        "flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold disabled:cursor-not-allowed",
        plan.comingSoon
          ? "border border-line bg-white text-slate"
          : "btn-hover bg-navy text-white",
        !canBuy && !plan.comingSoon && "opacity-50",
        className,
      )}
    >
      {plan.comingSoon ? <ClockIcon size={16} /> : <CrownIcon size={16} />}
      {plan.comingSoon ? t("pricing.comingSoon") : t("billingUi.buy")}
    </button>
  );
};

// Kompyuter: nomi, tavsifi, narxi, muddati, ✓/✗ imkoniyatlar, "Sotib olish" ("Tez kunda" — xira karta)
const PlanCard = (props: CardProps) => {
  const { t } = useTranslation();
  const { plan, active } = props;
  return (
    <article
      className={cn(
        "relative flex min-w-0 flex-col gap-4 rounded-3xl bg-white p-6",
        plan.isPopular ? "border-2 border-navy shadow-lift" : "border border-line",
        plan.comingSoon && "bg-white/60",
      )}
    >
      {(plan.isPopular || active) && (
        <span className="absolute -top-3 left-6 flex gap-2">
          {plan.isPopular && (
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-navy uppercase">
              ⭐ {t("billingUi.popular")}
            </span>
          )}
          {active && (
            <span className="rounded-full bg-ok-bg px-3 py-1 text-xs font-extrabold text-ok-text uppercase">
              {t("pricing.current")}
            </span>
          )}
        </span>
      )}
      <div className={cn("flex flex-col gap-4", plan.comingSoon && "opacity-70")}>
        <div className="flex flex-col gap-1.5">
          <h2 className="m-0 text-lg font-extrabold">{plan.title}</h2>
          {plan.description && <span className="text-sm text-muted">{plan.description}</span>}
        </div>
        <Price amount={plan.priceUzs} className="text-[28px] leading-none xl:text-[32px]" />
        <b className="border-b border-line pb-4 text-sm font-bold">{t("billingUi.useDays", { count: plan.durationDays })}</b>
      </div>
      <ul className={cn("m-0 flex flex-1 list-none flex-col gap-3 p-0", plan.comingSoon && "opacity-70")}>
        {PLAN_FEATURES.map((f) => {
          const ok = plan.features.includes(f);
          return (
            <li key={f} className={cn("flex items-center gap-2.5 text-sm", ok ? "text-ink" : "text-subtle")}>
              {ok ? (
                <CheckIcon size={16} strokeWidth={2.6} className="flex-none text-ok" />
              ) : (
                <XIcon size={16} strokeWidth={2} className="flex-none text-pale" />
              )}
              <span className="sr-only">{ok ? t("billingUi.included") : t("billingUi.notIncluded")}: </span>
              {t(`billingUi.feature.${f}`)}
            </li>
          );
        })}
      </ul>
      <BuyButton {...props} />
    </article>
  );
};

// Telefon: nomi + belgi, "65 000 so'm · 30 kun", faqat bor imkoniyatlar (yashil chiplar)
const PlanCardCompact = (props: CardProps) => {
  const { t } = useTranslation();
  const { plan, active } = props;
  return (
    <article
      className={cn(
        "flex min-w-0 flex-col gap-3.5 rounded-3xl p-4 sm:p-5",
        plan.isPopular ? "border-2 border-navy bg-white" : "border border-line bg-white",
        plan.comingSoon && "bg-white/60",
      )}
    >
      <div className={cn("flex flex-col gap-3", plan.comingSoon && "opacity-70")}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-lg font-extrabold">{plan.title}</h2>
          {plan.comingSoon ? (
            <span className="rounded-full bg-soft px-3 py-1 text-xs font-extrabold text-muted">{t("pricing.comingSoon")}</span>
          ) : plan.isPopular ? (
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-navy">⭐ {t("billingUi.popularShort")}</span>
          ) : (
            active && (
              <span className="rounded-full bg-ok-bg px-3 py-1 text-xs font-extrabold text-ok-text">{t("pricing.current")}</span>
            )
          )}
        </div>
        <span className="flex flex-wrap items-baseline gap-1.5">
          <b className="text-2xl leading-none font-extrabold tracking-tight">{priceNumber(plan.priceUzs)}</b>
          <span className="text-sm text-muted">
            {t("pricing.currency")} · {t("billingUi.daysShort", { count: plan.durationDays })}
          </span>
        </span>
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {PLAN_FEATURES.filter((f) => plan.features.includes(f)).map((f) => (
            <li key={f} className="flex items-center gap-1.5 rounded-full bg-ok-bg px-2.5 py-1 text-xs font-bold text-ok-text">
              <CheckIcon size={12} strokeWidth={3} />
              {t(`billingUi.featureShort.${f}`)}
            </li>
          ))}
        </ul>
      </div>
      {!plan.comingSoon && <BuyButton {...props} />}
    </article>
  );
};
