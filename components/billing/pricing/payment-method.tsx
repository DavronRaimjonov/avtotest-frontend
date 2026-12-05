"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PaymentProvider, Plan } from "@/@types";
import { Modal, PlannedBadge } from "@/components/dashboard/ui";
import { ArrowRightIcon } from "@/components/ui/icons";
import { useAccess } from "@/hooks/useAccess";
import { TELEGRAM_URL } from "@/lib/constants";
import { cn, formatDate } from "@/lib/helpers";
import { useCreateOrderMutation } from "@/request/mutation";
import { priceNumber, purchaseEndsAt } from "../utils";

const PROVIDERS: Record<PaymentProvider, { label: string; color: string }> = {
  click: { label: "Click", color: "text-[#0066FF]" },
  payme: { label: "Payme", color: "text-[#00B4B4]" },
};

type Props = {
  plan: Plan;
  // Faqat serverda ulangan to'lov tizimlari
  providers: PaymentProvider[];
  onClose: () => void;
};

// To'lov usulini tanlash: tarif, muddat ("… gacha"), Click / Payme, promokod (🕓 rejada), "To'lovga o'tish".
// POST /orders → paymentUrl ga shu tabda o'tiladi; sahifa almashguncha oyna bloklanadi (ikki marta bosilmasin)
export const PaymentMethodModal = ({ plan, providers, onClose }: Props) => {
  const { t } = useTranslation();
  const { access } = useAccess();
  const order = useCreateOrderMutation();
  const busy = order.isPending || order.isSuccess;
  const [provider, setProvider] = useState<PaymentProvider | null>(providers[0] ?? null);
  const price = `${priceNumber(plan.priceUzs)} ${t("pricing.currency")}`;
  // Markaz o'quvchisiga promokod qo'llanmaydi
  const showPromo = access?.current?.planCode !== "school";

  return (
    <Modal titleId="pay-title" title={t("payment.chooseMethod")} onClose={onClose} locked={busy}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 rounded-2xl bg-bg px-4 py-3.5">
        <div className="flex min-w-0 flex-col gap-1">
          <b className="text-base font-extrabold">{plan.title}</b>
          <span className="text-[13px] text-muted">
            {t("billingUi.daysShort", { count: plan.durationDays })} ·{" "}
            {t("account.until", { date: formatDate(purchaseEndsAt(plan, access)) })}
          </span>
        </div>
        <b className="text-lg font-extrabold whitespace-nowrap">{price}</b>
      </div>

      {access?.current && <p className="m-0 -mt-1 text-xs leading-relaxed text-muted">{t("billingUi.queueInfo")}</p>}

      <div role="radiogroup" aria-label={t("payment.chooseMethod")} className="grid grid-cols-2 gap-3">
        {providers.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={provider === p}
            disabled={busy}
            onClick={() => setProvider(p)}
            className={cn(
              "flex h-15 items-center justify-center rounded-2xl bg-white text-xl font-extrabold tracking-tight disabled:cursor-wait",
              PROVIDERS[p].color,
              provider === p ? "border-2 border-navy" : "border border-line hover:border-pale",
            )}
          >
            {PROVIDERS[p].label}
          </button>
        ))}
      </div>

      {showPromo && (
        <div className="flex items-center gap-3">
          <label htmlFor="promo" className="sr-only">
            {t("billingUi.promo")}
          </label>
          <input
            id="promo"
            disabled
            placeholder={t("billingUi.promo")}
            className="h-11 min-w-0 flex-1 rounded-2xl border border-dashed border-pale bg-white px-4 text-sm placeholder:text-subtle disabled:cursor-not-allowed"
          />
          <PlannedBadge />
        </div>
      )}

      <button
        type="button"
        disabled={busy || !provider}
        onClick={() => provider && order.mutate({ planId: plan.id, provider })}
        className="btn-hover flex h-12 items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-center text-sm font-extrabold text-white disabled:cursor-wait disabled:opacity-70"
      >
        <ArrowRightIcon size={16} className="flex-none" />
        {busy ? t("payment.redirecting") : t("billingUi.goPay", { price })}
      </button>

      <p className="m-0 text-center text-xs leading-relaxed text-muted">
        {t("billingUi.returnNote")}{" "}
        {TELEGRAM_URL && (
          <>
            · {t("payment.cashNote")}{" "}
            <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="font-bold text-navy-2">
              Telegram
            </a>
          </>
        )}
      </p>
    </Modal>
  );
};
