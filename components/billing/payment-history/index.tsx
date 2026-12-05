"use client";

import { useTranslation } from "react-i18next";
import type { OrderProvider, OrderStatus } from "@/@types";
import { Card } from "@/components/dashboard/ui";
import { useOrdersQuery } from "@/hooks/useQuery";
import { cn, formatDate } from "@/lib/helpers";
import { priceNumber } from "../utils";

const STATUS_TONE: Record<OrderStatus, string> = {
  paid: "bg-ok-bg text-ok-text",
  pending: "bg-tint-yellow text-tint-yellow-fg",
  cancelled: "bg-bad-bg text-bad-text",
  refunded: "bg-soft text-muted",
};

// To'lovlar tarixi (GET /orders — paid va refunded): sana, tarif · muddat, summa, usul, holat
export const PaymentHistory = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useOrdersQuery();
  const providerLabel = (p: OrderProvider) => (p === "manual" ? t("account.manual") : p === "click" ? "Click" : "Payme");

  return (
    <Card className="@container flex min-w-0 flex-col gap-3">
      <h2 className="m-0 text-base font-extrabold sm:text-lg">{t("account.payments")}</h2>
      {isPending ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-12 animate-pulse rounded-xl bg-soft" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted">{t("billingUi.paymentsError")}</span>
          <button type="button" onClick={() => refetch()} className="text-sm font-bold text-navy-2 underline">
            {t("common.retry")}
          </button>
        </div>
      ) : !data.items.length ? (
        <p className="m-0 text-sm text-muted">{t("billingUi.paymentsEmpty")}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {data.items.map((o) => (
            <li
              key={o.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-b border-line py-3 text-sm last:border-b-0 @md:grid-cols-[84px_minmax(0,1fr)_auto_60px_auto]"
            >
              <span className="text-muted @max-md:hidden">{formatDate(o.paidAt ?? o.createdAt)}</span>
              <span className="flex min-w-0 flex-col">
                <b className="truncate font-extrabold">
                  {o.planTitle} · {t("billingUi.daysShort", { count: o.durationDays })}
                </b>
                <span className="text-xs text-muted @md:hidden">
                  {formatDate(o.paidAt ?? o.createdAt)} · {providerLabel(o.provider)}
                </span>
              </span>
              <span className={cn("text-right whitespace-nowrap", o.status === "refunded" && "text-subtle line-through")}>
                {priceNumber(o.amount)} {t("pricing.currency")}
              </span>
              <span className="text-muted @max-md:hidden">{providerLabel(o.provider)}</span>
              <span
                className={cn(
                  "w-fit rounded-full px-2.5 py-1 text-xs font-extrabold @max-md:col-span-2 @md:justify-self-end",
                  STATUS_TONE[o.status],
                )}
              >
                {t(`billingUi.status.${o.status}`)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};
