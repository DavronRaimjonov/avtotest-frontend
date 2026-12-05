"use client";

import { useTranslation } from "react-i18next";
import type { Plan, PlanFeature } from "@/@types";
import { Modal } from "@/components/dashboard/ui";
import { ArrowRightIcon, LockIcon, LoginIcon, XIcon } from "@/components/ui/icons";
import { useAccess } from "@/hooks/useAccess";
import { usePlansQuery } from "@/hooks/useQuery";
import { useRouter } from "@/hooks/useRouter";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";
import { usePaywallStore } from "@/store/paywall.store";
import { byPrice, priceNumber } from "../utils";

// "Real imtihon tarif bilan ochiladi": PREMIUM_REQUIRED kelganda yoki qulflangan elementni bosganda.
// Matn feature'ga qarab, pastida shu imkoniyat qaysi tariflarda borligi (arzonidan: "… dan ochiladi", keyingilari "+ farqi")
export const PaywallModal = () => {
  const open = usePaywallStore((s) => s.open);
  if (!open) return null;
  return <PaywallDialog />;
};

const PaywallDialog = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const feature = usePaywallStore((s) => s.feature);
  const close = usePaywallStore((s) => s.closePaywall);
  const hasSession = useAuthStore((s) => s.hasSession);
  const openLogin = useAuthStore((s) => s.openLogin);
  const { access } = useAccess();
  const { data: plans, isPending } = usePlansQuery();
  const included = byPrice((plans?.items ?? []).filter((p) => !feature || p.features.includes(feature)));
  const known: PlanFeature | null = feature && feature !== "all_tests" ? feature : null;
  // Markaz o'quvchisi: video va mnemonika markaz orqali ochilmaydi — "Videodarslar Max tarifida"
  const schoolMax = access?.current?.planCode === "school" && (feature === "videos" || feature === "mnemonics");

  const toPricing = () => {
    close();
    // Mehmonga avval kirish, keyin narxlar sahifasi
    if (hasSession) router.push(ROUTES.pricing);
    else openLogin(() => router.push(ROUTES.pricing));
  };

  return (
    <Modal titleId="paywall-title" onClose={close} className="sm:max-w-128">
      <span className="flex size-13 items-center justify-center rounded-2xl bg-navy text-accent">
        <LockIcon size={22} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 id="paywall-title" className="m-0 text-lg leading-tight font-extrabold tracking-tight sm:text-xl">
          {known ? t("billingUi.paywallTitle", { name: t(`billingUi.featureName.${known}`) }) : t("paywall.title")}
        </h2>
        <p className="m-0 text-sm leading-relaxed text-muted">
          {schoolMax ? t(`billingUi.schoolMax.${feature}`) : known ? t(`billingUi.featureDesc.${known}`) : t("paywall.text")}
        </p>
      </div>

      {isPending ? (
        <span className="h-30 animate-pulse rounded-2xl bg-soft" />
      ) : (
        included.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {included.map((p, i) => (
              <PlanRow key={p.id} plan={p} prev={included[i - 1]} />
            ))}
          </ul>
        )
      )}

      <div className="grid gap-2.5 min-[360px]:grid-cols-2">
        <button
          type="button"
          onClick={close}
          className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-3 text-sm font-extrabold text-ink hover:border-navy"
        >
          <XIcon size={16} />
          {t("common.close")}
        </button>
        <button
          type="button"
          onClick={toPricing}
          className="btn-hover flex h-11 items-center justify-center gap-2 rounded-2xl bg-navy px-3 text-sm font-extrabold text-white"
        >
          {hasSession ? <ArrowRightIcon size={16} /> : <LoginIcon size={16} />}
          {hasSession ? t("paywall.cta") : t("billingUi.loginShort")}
        </button>
      </div>
    </Modal>
  );
};

// "Standart — dan ochiladi — 45 000 so'm · 14 kun" / "Pro — + aqlli takrorlash — 65 000 so'm · 30 kun"
const PlanRow = ({ plan, prev }: { plan: Plan; prev?: Plan }) => {
  const { t } = useTranslation();
  const extra = prev
    ? plan.features
        .filter((f) => !prev.features.includes(f))
        .map((f) => t(`pricing.feature.${f}`).toLocaleLowerCase())
        .join(", ")
    : null;

  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-3",
        plan.isPopular ? "border-[1.5px] border-navy" : "border border-line",
        plan.comingSoon && "opacity-60",
      )}
    >
      <b className="text-base font-extrabold">{plan.title}</b>
      <span className="ml-auto text-[13px] text-muted">{prev ? (extra ? `+ ${extra}` : "") : t("billingUi.opensFrom")}</span>
      <b className="text-sm font-extrabold max-sm:w-full">
        {plan.comingSoon
          ? t("pricing.comingSoon")
          : `${priceNumber(plan.priceUzs)} ${t("pricing.currency")} · ${t("billingUi.daysShort", { count: plan.durationDays })}`}
      </b>
    </li>
  );
};
