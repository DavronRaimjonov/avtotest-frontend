"use client";

import { useTranslation } from "react-i18next";
import type { DailyStats, DailyStatsItem } from "@/@types";
import { FlameIcon } from "@/components/dashboard/icons";
import { Card, ErrorBox, Skeleton } from "@/components/dashboard/ui";
import { useDailyStatsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { formatNumber, longDate, weekdayName } from "./utils";

// Faollik kalendari — 5 hafta (GET /me/stats/daily?days=35): 5 ustun × 7 qator, eskidan yangiga.
// Katak rangi items[].answered bo'yicha: 0 — kulrang, keyin 4 daraja (davrdagi eng faol kunga nisbatan)

const LEVELS = ["bg-soft", "bg-[#C9D6FF]", "bg-[#8FA8FF]", "bg-[#2F6BFF]", "bg-navy"];

const levelOf = (answered: number, max: number) => {
  if (answered <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((answered / max) * 4)));
};

// Seriya belgisi: "🔥 6 kun ketma-ket" (0 bo'lsa ko'rsatilmaydi)
export const StreakBadge = ({ count, short, className }: { count: number; short?: boolean; className?: string }) => {
  const { t } = useTranslation();
  if (count <= 0) return null;
  return (
    <span className={cn("inline-flex flex-none items-center gap-1 rounded-full bg-warn-bg px-2.5 py-1 text-xs font-extrabold text-warn-text", className)}>
      <FlameIcon size={13} />
      {short ? t("dash.days", { count }) : t("dash.streakBadge", { count })}
    </span>
  );
};

const Grid = ({ items }: { items: DailyStatsItem[] }) => {
  const { t } = useTranslation();
  const max = Math.max(0, ...items.map((d) => d.answered));
  const active = items.filter((d) => d.answered > 0).length;
  return (
    <ol
      aria-label={`${t("dash.activityTitle")}: ${t("statsPage.activityHint", { count: active })}`}
      className="m-0 grid w-fit list-none grid-flow-col grid-rows-7 gap-1.5 p-0"
    >
      {items.map((d) => (
        <li
          key={d.date}
          title={t("dash.activityCell", { date: longDate(d.date), count: d.answered })}
          className={cn("size-6 rounded-md sm:size-7", LEVELS[levelOf(d.answered, max)])}
        >
          <span className="sr-only">{t("dash.activityCell", { date: longDate(d.date), count: d.answered })}</span>
        </li>
      ))}
    </ol>
  );
};

const Legend = () => {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted" aria-hidden="true">
      {t("dash.less")}
      {LEVELS.map((c) => (
        <span key={c} className={cn("size-3 rounded-sm", c)} />
      ))}
      {t("dash.more")}
    </span>
  );
};

// variant: dashboard — o'ng tomonda "23 kun faol · 64 test" va shkala (telefonda faqat katakchalar);
// stats — pastda "23 kun faol · eng faol kun: payshanba"
export const ActivityCard = ({ variant = "dashboard", className }: { variant?: "dashboard" | "stats"; className?: string }) => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useDailyStatsQuery(35);
  if (isPending) return <Skeleton className={cn("h-72", className)} />;
  if (isError) return <ErrorBox text={t("dash.activityError")} onRetry={() => refetch()} className={className} />;
  return <ActivityBody data={data} variant={variant} className={className} />;
};

const ActivityBody = ({ data, variant, className }: { data: DailyStats; variant: "dashboard" | "stats"; className?: string }) => {
  const { t } = useTranslation();
  const active = data.totals.activeDays;
  return (
    <Card className={cn("flex min-w-0 flex-col gap-4 max-sm:p-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-base font-extrabold lg:text-lg">
          {variant === "stats" ? (
            <>
              <span className="md:hidden">{t("statsPage.activityShort")}</span>
              <span className="max-md:hidden">{t("dash.activityTitle")}</span>
            </>
          ) : (
            t("dash.activityTitle")
          )}
        </h2>
        <StreakBadge count={data.streak?.current ?? 0} short className={variant === "stats" ? "max-md:hidden" : undefined} />
      </div>
      {variant === "dashboard" ? (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4 max-lg:justify-center">
          <Grid items={data.items} />
          <div className="flex flex-col gap-2 max-lg:hidden">
            <span className="text-sm text-muted">
              <b className="text-xl font-extrabold text-ink">{active}</b> {t("dash.activeDaysUnit")}
            </span>
            <span className="text-sm text-muted">
              <b className="text-xl font-extrabold text-ink">{formatNumber(data.totals.tests)}</b> {t("dash.testsUnit")}
            </span>
            <Legend />
          </div>
        </div>
      ) : (
        <>
          <div className="flex justify-center md:justify-start">
            <Grid items={data.items} />
          </div>
          <span className="mt-auto text-[13px] text-muted max-md:hidden">
            {t("statsPage.activityHint", { count: active })}
            {data.bestWeekday ? ` · ${t("statsPage.bestDayShort", { day: weekdayName(t, data.bestWeekday) })}` : ""}
          </span>
        </>
      )}
    </Card>
  );
};
