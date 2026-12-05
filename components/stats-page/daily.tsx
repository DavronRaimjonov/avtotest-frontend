"use client";

import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DailyStats, DailyStatsItem, StatsPeriod } from "@/@types";
import { FlameIcon } from "@/components/dashboard/icons";
import { Card, ErrorBox, Skeleton } from "@/components/dashboard/ui";
import { useDailyStatsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { duration, formatNumber, longDate, pct, shortDate, weekdayName, weekdayOf } from "./utils";

// /stats davr bloki (GET /me/stats/daily, API-app.md 2.6): 7 / 14 / 30 kun almashtirgich, 4 ta ko'rsatkich
// (oldingi davrga nisbatan), kunlik ustunlar (javoblar / aniqlik / vaqt) va davr xulosasi. 35 kun — faollik kalendari (activity.tsx)

export type Period = Exclude<StatsPeriod, 35>;
const PERIODS: Period[] = [7, 14, 30];

export const PeriodSwitch = ({ value, onChange }: { value: Period; onChange: (days: Period) => void }) => {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("statsPage.period")} className="flex w-fit rounded-2xl border border-line bg-white p-1">
      {PERIODS.map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={d === value}
          onClick={() => onChange(d)}
          className={cn(
            "h-10 rounded-xl px-3.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:px-5",
            d === value ? "bg-navy text-white" : "text-muted hover:text-ink",
          )}
        >
          {t("statsPage.days", { count: d })}
        </button>
      ))}
    </div>
  );
};

// "12.11 – 25.11.2026 · oldingi 14 kunga nisbatan"
export const PeriodRange = ({ days }: { days: Period }) => {
  const { t } = useTranslation();
  const { data } = useDailyStatsQuery(days);
  if (!data) return null;
  return (
    <span className="text-[13px] text-muted sm:text-sm">
      {t("statsPage.range", { from: shortDate(data.from), to: longDate(data.to), count: data.days })}
    </span>
  );
};

export const DailySection = ({ days }: { days: Period }) => {
  const { t } = useTranslation();
  const { data, isPending, isError, isPlaceholderData, refetch } = useDailyStatsQuery(days);

  if (isError && !data) return <ErrorBox text={t("statsPage.dailyError")} onRetry={() => refetch()} />;
  if (isPending || !data) {
    return (
      <div className="flex flex-col gap-4 lg:gap-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 lg:h-32" />
          ))}
        </div>
        <div className="grid gap-4 lg:gap-6 xl:grid-cols-[1.7fr_1fr]">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={t("statsPage.periodTitle", { count: days })}
      aria-busy={isPlaceholderData || undefined}
      className={cn("flex flex-col gap-4 transition-opacity lg:gap-6", isPlaceholderData && "opacity-60")}
    >
      <Totals data={data} />
      <div className="grid items-stretch gap-4 lg:gap-6 xl:grid-cols-[1.7fr_1fr]">
        <DailyChart data={data} />
        <Summary data={data} />
      </div>
    </section>
  );
};

// Farq belgisi: "▲ 38%" (yashil) / "▼ 4" (qizil) / "± 0"
const Delta = ({ value, suffix = "" }: { value: number | null; suffix?: string }) => {
  const { t } = useTranslation();
  if (value === null) return null;
  return (
    <span
      title={t("statsPage.vsPrevious")}
      className={cn(
        "w-fit rounded-full px-2.5 py-1 text-xs font-extrabold",
        value > 0 ? "bg-ok-bg text-ok-text" : value < 0 ? "bg-bad-bg text-bad-text" : "bg-soft text-muted",
      )}
    >
      {value > 0 ? "▲ " : value < 0 ? "▼ " : "± "}
      {Math.abs(value)}
      {suffix}
      <span className="sr-only"> — {t("statsPage.vsPrevious")}</span>
    </span>
  );
};

const Tile = ({ label, value, children }: { label: string; value: React.ReactNode; children?: React.ReactNode }) => (
  <li>
    <Card as="div" className="flex h-full min-w-0 flex-col gap-2.5 max-sm:p-4">
      <span className="text-xs font-semibold text-muted sm:text-[13px]">{label}</span>
      <b className="text-2xl leading-none font-extrabold tracking-tight lg:text-[28px]">{value}</b>
      {children}
    </Card>
  </li>
);

const Totals = ({ data }: { data: DailyStats }) => {
  const { t } = useTranslation();
  const { totals: cur, previous: prev, streak } = data;
  // Javoblar — foizda o'zgarish, aniqlik — ballda (foiz punkti)
  const answeredDelta = prev.answered > 0 ? Math.round(((cur.answered - prev.answered) / prev.answered) * 100) : null;
  const rateDelta = cur.correctRate !== null && prev.correctRate !== null ? cur.correctRate - prev.correctRate : null;

  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 lg:gap-6 xl:grid-cols-4">
      <Tile label={t("statsPage.answered")} value={formatNumber(cur.answered)}>
        <Delta value={answeredDelta} suffix="%" />
      </Tile>
      <Tile label={t("statsPage.metric.rate")} value={pct(cur.correctRate)}>
        <Delta value={rateDelta} />
      </Tile>
      <Tile label={t("statsPage.testsExams")} value={`${cur.tests} · ${cur.exams}`}>
        <span className="text-xs text-muted sm:text-[13px]">{t("statsPage.examsPassedN", { passed: cur.examsPassed, total: cur.exams })}</span>
      </Tile>
      <Tile label={t("statsPage.activeDays")} value={`${cur.activeDays} / ${data.days}`}>
        {streak && streak.current > 0 && (
          <span className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-2xl bg-tint-yellow px-2.5 py-1 text-xs font-extrabold text-tint-yellow-fg">
            <FlameIcon size={13} />
            {t("dash.streakBadge", { count: streak.current })} · {t("dash.record", { count: streak.best })}
          </span>
        )}
        {streak && streak.current > 0 && !streak.activeToday && <span className="text-xs text-muted">{t("dash.streakKeep")}</span>}
      </Tile>
    </ul>
  );
};

type Metric = "answered" | "rate" | "time";
const METRICS: Metric[] = ["answered", "rate", "time"];

const metricValue = (d: DailyStatsItem, m: Metric) =>
  m === "answered" ? d.answered : m === "rate" ? (d.correctRate ?? 0) : Math.round(d.timeSec / 60);

const metricText = (t: TFunction, d: DailyStatsItem, m: Metric) =>
  m === "answered" ? t("statsPage.answeredN", { count: d.answered }) : m === "rate" ? pct(d.correctRate) : duration(t, d.timeSec);

// 30 kunda har 5-kun ostiga sana yoziladi (oxirgi kun — doim), 7/14 da — hafta kuni
const LABEL_STEP: Record<Period, number> = { 7: 1, 14: 1, 30: 5 };

const MetricSwitch = ({ value, onChange }: { value: Metric; onChange: (m: Metric) => void }) => {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("statsPage.metricLabel")} className="flex w-fit rounded-2xl border border-line p-1">
      {METRICS.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={m === value}
          onClick={() => onChange(m)}
          className={cn(
            "h-9 rounded-xl px-3 text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:px-4 sm:text-sm",
            m === value ? "bg-navy text-white" : "text-muted hover:text-ink",
          )}
        >
          {t(`statsPage.metric.${m}`)}
        </button>
      ))}
    </div>
  );
};

// Ustunlar: tanlangan ko'rsatkich; javobsiz kun — past kulrang, bugun — to'q ko'k. Sichqoncha / fokusda — tafsilot
const DailyChart = ({ data }: { data: DailyStats }) => {
  const { t } = useTranslation();
  const [metric, setMetric] = useState<Metric>("answered");
  const items = data.items;
  const max = metric === "rate" ? 100 : Math.max(1, ...items.map((d) => metricValue(d, metric)));
  const step = LABEL_STEP[data.days as Period] ?? 1;
  const empty = items.every((d) => d.answered === 0 && d.timeSec === 0);
  const n = items.length;

  return (
    <Card className="flex min-w-0 flex-col gap-5 max-sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-base font-extrabold lg:text-lg">{t("statsPage.dailyTitle")}</h2>
        <MetricSwitch value={metric} onChange={setMetric} />
      </div>

      <div className="relative h-44 sm:h-56">
        <ul aria-label={t("statsPage.dailyLabel")} className={cn("relative m-0 flex h-full list-none items-end p-0", n > 14 ? "gap-0.5 sm:gap-1" : "gap-1 sm:gap-2")}>
          {items.map((d, i) => {
            const v = metricValue(d, metric);
            const height = v ? Math.max(3, (v / max) * 100) : 0;
            const today = i === n - 1;
            return (
              <li
                key={d.date}
                tabIndex={0}
                className="group relative flex h-full min-w-0 flex-1 items-end justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-navy"
              >
                <span className="sr-only">
                  {longDate(d.date)}: {metricText(t, d, metric)}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "block w-full max-w-14 rounded-t-lg transition-colors",
                    !v ? "h-1 bg-soft" : today ? "bg-[#2F6BFF]" : "bg-[#9DB5FF] group-hover:bg-[#2F6BFF] group-focus-visible:bg-[#2F6BFF]",
                  )}
                  style={v ? { height: `${height}%` } : undefined}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute z-10 mb-1.5 hidden w-max max-w-48 flex-col rounded-xl bg-navy px-3 py-2 text-xs text-white shadow-float group-hover:flex group-focus-visible:flex",
                    i < 2 ? "left-0" : i >= n - 2 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                  style={{ bottom: `${height}%` }}
                >
                  <b className="font-extrabold">{longDate(d.date)}</b>
                  <span>{t("statsPage.answeredN", { count: d.answered })}</span>
                  <span>
                    {t("statsPage.metric.rate")}: {pct(d.correctRate)}
                  </span>
                  <span>
                    {t("statsPage.metric.time")}: {duration(t, d.timeSec)}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        {empty && (
          <p className="absolute inset-x-0 top-1/2 m-0 -translate-y-1/2 text-center text-sm text-muted">{t("statsPage.dailyEmpty")}</p>
        )}
      </div>
      <div aria-hidden="true" className={cn("-mt-3 flex", n > 14 ? "gap-0.5 sm:gap-1" : "gap-1 sm:gap-2")}>
        {items.map((d, i) => (
          <span key={d.date} className="min-w-0 flex-1 text-center text-[10px] whitespace-nowrap text-muted sm:text-xs">
            {data.days === 30
              ? (n - 1 - i) % step === 0
                ? shortDate(d.date)
                : ""
              : t(`statsPage.weekdayShort.${weekdayOf(d.date)}`)}
          </span>
        ))}
      </div>
      <p className="m-0 text-xs text-muted sm:text-[13px]">
        {t("statsPage.chartNote")}
        {data.bestWeekday ? ` ${t("statsPage.bestDay", { day: weekdayName(t, data.bestWeekday) })}.` : ""}
      </p>
    </Card>
  );
};

// Davr xulosasi: to'g'ri / xato javoblar, o'qish vaqti, real imtihon, oldingi davr
const Summary = ({ data }: { data: DailyStats }) => {
  const { t } = useTranslation();
  const { totals: cur, previous: prev } = data;
  const rows: { key: string; label: string; value: string; tone?: string }[] = [
    { key: "correct", label: t("statsPage.correct"), value: formatNumber(cur.correct) },
    { key: "wrong", label: t("statsPage.wrong"), value: formatNumber(Math.max(0, cur.answered - cur.correct)), tone: "text-bad-text" },
    { key: "time", label: t("statsPage.studyTime"), value: duration(t, cur.timeSec) },
    { key: "exams", label: t("statsPage.exams"), value: t("statsPage.examsPassedN", { passed: cur.examsPassed, total: cur.exams }) },
    {
      key: "previous",
      label: t("statsPage.previous", { count: data.days }),
      value: t("statsPage.previousValue", { answered: formatNumber(prev.answered), rate: pct(prev.correctRate) }),
    },
  ];
  return (
    <Card className="flex min-w-0 flex-col gap-4 max-sm:p-4">
      <h2 className="m-0 text-base font-extrabold lg:text-lg">{t("statsPage.summary")}</h2>
      <dl className="m-0 flex flex-col gap-3.5">
        {rows.map((r) => (
          <div key={r.key} className="flex items-baseline justify-between gap-3 text-sm">
            <dt className="min-w-0 text-muted">{r.label}</dt>
            <dd className={cn("m-0 text-right font-extrabold", r.tone)}>{r.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
};
