"use client";

import { useTranslation } from "react-i18next";
import type { DailyStatsItem } from "@/@types";
import { formatNumber, longDate } from "@/components/stats-page/utils";
import { useDailyStatsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { FlameIcon } from "../icons";
import { Card, ErrorBox, Skeleton } from "../ui";
import { cardTitle } from "./shared";

// Faollik katakchalari: 0 — kulrang, keyin 4 daraja (davrdagi eng faol kunga nisbatan)
const LEVELS = ["bg-soft", "bg-[#C9D6FF]", "bg-[#8FA8FF]", "bg-[#2F6BFF]", "bg-navy"];

const levelOf = (answered: number, max: number) => {
  if (answered <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((answered / max) * 4)));
};

const ActivityGrid = ({ items }: { items: DailyStatsItem[] }) => {
  const { t } = useTranslation();
  const max = Math.max(0, ...items.map((d) => d.answered));
  return (
    <ol
      aria-label={t("dash.activityTitle")}
      className="m-0 grid w-fit list-none grid-flow-col grid-rows-7 gap-1.5 p-0 max-lg:gap-2"
    >
      {items.map((d) => {
        const label = t("dash.activityCell", { date: longDate(d.date), count: d.answered });
        return (
          <li key={d.date} title={label} className={cn("size-9 rounded-lg lg:size-6 lg:rounded-md", LEVELS[levelOf(d.answered, max)])}>
            <span className="sr-only">{label}</span>
          </li>
        );
      })}
    </ol>
  );
};

// Faollik — 5 hafta (GET /me/stats/daily?days=35): 🔥 seriya, 7×5 katak; kompyuterda o'ngda "23 kun faol", "64 test", shkala
export const ActivityMini = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useDailyStatsQuery(35);
  if (isPending) return <Skeleton className="h-80 lg:h-full lg:min-h-60" />;
  if (isError) return <ErrorBox text={t("dash.activityError")} onRetry={() => refetch()} />;
  const streak = data.streak?.current ?? 0;

  return (
    <Card className="flex flex-col gap-5 lg:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className={cardTitle}>{t("dash.activityTitle")}</h2>
        {streak > 0 && (
          <span className="inline-flex flex-none items-center gap-1 rounded-full bg-warn-bg px-3 py-1 text-sm font-bold text-warn-text">
            <FlameIcon size={14} />
            <span className="lg:hidden">{t("dash.days", { count: streak })}</span>
            <span className="max-lg:hidden">{t("dash.streakBadge", { count: streak })}</span>
          </span>
        )}
      </div>
      <div className="flex items-end gap-5 max-lg:justify-center">
        <ActivityGrid items={data.items} />
        <div className="flex flex-col gap-2 max-lg:hidden">
          <span className="text-sm text-muted">
            <b className="text-xl font-extrabold text-ink">{data.totals.activeDays}</b> {t("dash.activeDaysUnit")}
          </span>
          <span className="text-sm text-muted">
            <b className="text-xl font-extrabold text-ink">{formatNumber(data.totals.tests)}</b> {t("dash.testsUnit")}
          </span>
          <span className="flex items-center gap-1 text-sm text-muted" aria-hidden="true">
            {t("dash.less")}
            {LEVELS.map((c) => (
              <span key={c} className={cn("size-3 rounded-sm", c)} />
            ))}
            {t("dash.more")}
          </span>
        </div>
      </div>
    </Card>
  );
};

/* ---------------- Tez havolalar ---------------- */
