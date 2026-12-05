"use client";

import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { AttemptSource, Readiness, UserStats } from "@/@types";
import { TargetIcon } from "@/components/dashboard/icons";
import { ReadinessRing } from "@/components/dashboard/ring";
import { Card, ErrorBox, Skeleton } from "@/components/dashboard/ui";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useReadinessQuery, useStatsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { useStartAttempt } from "@/request/mutation";
import { ActivityCard } from "./activity";
import { DailySection, type Period, PeriodRange, PeriodSwitch } from "./daily";
import { Donut, type DonutSegment } from "./donut";
import { Radar, radarTopics } from "./radar";
import { formatNumber } from "./utils";

// "Imtihonga tayyorlik" darajasi 85% dan "tayyor"
const READY_AT = 85;

// /stats (dizayn 13, 41, M7). Kompyuter: tayyorlik bloki → 7/14/30 kun almashtirgich va davr bloki (41, daily.tsx) →
// testlar turi · javoblar · faollik (5 hafta) → tayyorlik grafigi (30 kun) va mavzular xaritasi (radar).
// Telefon (M7): tayyorlik → grafik → ikki halqa yonma-yon → mavzular xaritasi → faollik; davr bloki — eng pastda.
// "O'tish ehtimoli" deb yozilmaydi — kafolat emas
export const StatsPage = () => {
  const { t } = useTranslation();
  const [days, setDays] = useState<Period>(7);
  const stats = useStatsQuery();
  const readiness = useReadinessQuery();

  return (
    <PageContainer>
      <PageHeader title={t("statsPage.title")} subtitle={t("statsPage.subtitle")} />

      {readiness.isError ? (
        <ErrorBox text={t("readiness.loadError")} onRetry={() => readiness.refetch()} />
      ) : readiness.isPending ? (
        <Skeleton className="h-40 lg:h-52" />
      ) : (
        <ReadinessHero data={readiness.data} />
      )}

      <div className="flex flex-col gap-4 max-lg:order-last lg:gap-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <PeriodSwitch value={days} onChange={setDays} />
          <PeriodRange days={days} />
        </div>
        <DailySection days={days} />
      </div>

      <div className="grid grid-cols-2 items-stretch gap-4 lg:gap-6 xl:grid-cols-12">
        {stats.isError ? (
          <ErrorBox
            text={t("profile.statsError")}
            onRetry={() => stats.refetch()}
            className="order-2 col-span-2 xl:order-1 xl:col-span-8"
          />
        ) : stats.isPending ? (
          <>
            <Skeleton className="order-2 h-56 md:h-72 xl:order-2 xl:col-span-4" />
            <Skeleton className="order-3 h-56 md:h-72 xl:order-1 xl:col-span-4" />
          </>
        ) : (
          <>
            <AnswersCard stats={stats.data} className="order-2 xl:order-2 xl:col-span-4" />
            <BySourceCard stats={stats.data} className="order-3 xl:order-1 xl:col-span-4" />
          </>
        )}
        <ActivityCard variant="stats" className="order-5 col-span-2 md:col-span-1 xl:order-3 xl:col-span-4" />

        {readiness.isError ? null : readiness.isPending ? (
          <Skeleton className="order-1 col-span-2 h-72 xl:order-4 xl:col-span-7 xl:h-100" />
        ) : (
          <ReadinessChart data={readiness.data} className="order-1 col-span-2 xl:order-4 xl:col-span-7" />
        )}
        {stats.isPending ? (
          <Skeleton className="order-4 col-span-2 h-100 md:col-span-1 xl:order-5 xl:col-span-5 xl:h-100" />
        ) : stats.isError ? null : (
          <TopicMapCard
            stats={stats.data}
            readiness={readiness.data}
            className="order-4 col-span-2 md:col-span-1 xl:order-5 xl:col-span-5"
          />
        )}
      </div>
    </PageContainer>
  );
};

// To'q ko'k blok: tayyorlik aylanasi + yakuniy testlar / aniqlik / bazani o'zlashtirish.
// Kompyuterda (13) — katta foiz, izoh va vazn; telefonda (M7) — nom, foiz va chiziq
const ReadinessHero = ({ data }: { data: Readiness }) => {
  const { t } = useTranslation();
  const { exam, accuracy, coverage } = data.components;
  const parts = [
    { key: "exam", label: t("statsPage.partExam"), part: exam, tone: "text-[#6E9BFF]", bar: "bg-[#6E9BFF]", hint: t("statsPage.heroExam", { count: exam.count, passed: exam.passed }) },
    { key: "accuracy", label: t("readiness.accuracy"), part: accuracy, tone: "text-[#4ADE80]", bar: "bg-[#4ADE80]", hint: t("statsPage.heroAccuracy", { count: accuracy.answered }) },
    {
      key: "coverage",
      label: t("statsPage.partCoverage"),
      short: t("statsPage.partCoverageShort"),
      part: coverage,
      tone: "text-accent",
      bar: "bg-accent",
      hint: t("statsPage.heroCoverage", { seen: formatNumber(coverage.seen), total: formatNumber(coverage.total) }),
    },
  ];

  return (
    <section
      aria-label={t("readiness.title")}
      className="flex items-center gap-4 rounded-3xl bg-navy p-4 text-white sm:gap-6 sm:p-6"
    >
      <div className="flex flex-none flex-col items-center gap-2">
        <ReadinessRing value={data.score} className="size-24 sm:size-32 lg:size-36" valueClassName="text-xl sm:text-[26px] lg:text-[32px]" />
        {!data.enoughData && <span className="max-w-40 text-center text-xs text-pale max-sm:hidden">{t("readiness.estimate")}</span>}
      </div>
      <ul className="m-0 grid min-w-0 flex-1 list-none gap-3 p-0 lg:grid-cols-3 lg:gap-0">
        {parts.map((p) => (
          <li key={p.key} className="flex min-w-0 flex-col gap-1.5 lg:border-l lg:border-white/15 lg:px-6">
            <div className="flex items-baseline justify-between gap-3 lg:flex-col lg:items-start lg:gap-2">
              <span className="min-w-0 truncate text-[13px] font-semibold lg:text-xs lg:font-bold lg:tracking-wide lg:text-pale lg:uppercase">
                {p.short ? (
                  <>
                    <span className="lg:hidden">{p.short}</span>
                    <span className="max-lg:hidden">{p.label}</span>
                  </>
                ) : (
                  p.label
                )}
              </span>
              <b className={cn("flex-none text-[13px] leading-none font-extrabold lg:text-[28px]", p.tone)}>
                <span className="text-white lg:hidden">{p.part.score}%</span>
                <span className="max-lg:hidden">{p.part.score}%</span>
              </b>
            </div>
            <span className="block h-1.5 overflow-hidden rounded-full bg-white/10 lg:hidden" aria-hidden="true">
              <span className={cn("block h-full rounded-full", p.bar)} style={{ width: `${Math.min(100, p.part.score)}%` }} />
            </span>
            <span className="text-[13px] text-pale max-lg:hidden">
              {p.hint} · {t("statsPage.weight", { n: Math.round(p.part.weight * 100) })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

// Testlar turi ranglari (dizayn: variant — ko'k, tasodifiy — sariq, imtihon — to'q ko'k, mavzu — yashil)
const SOURCE_COLORS: Record<AttemptSource, { stroke: string; dot: string }> = {
  variant: { stroke: "stroke-[#2F6BFF]", dot: "bg-[#2F6BFF]" },
  random: { stroke: "stroke-accent", dot: "bg-accent" },
  exam: { stroke: "stroke-navy", dot: "bg-navy" },
  topic: { stroke: "stroke-ok", dot: "bg-ok" },
  mistakes: { stroke: "stroke-bad", dot: "bg-bad" },
  hard: { stroke: "stroke-warn", dot: "bg-warn" },
  review: { stroke: "stroke-[#8FA8FF]", dot: "bg-[#8FA8FF]" },
  marathon: { stroke: "stroke-[#6D3FD9]", dot: "bg-[#6D3FD9]" },
  bookmarks: { stroke: "stroke-navy-2", dot: "bg-navy-2" },
  group: { stroke: "stroke-subtle", dot: "bg-subtle" },
};

const SOURCE_ORDER = Object.keys(SOURCE_COLORS) as AttemptSource[];

// Halqali kartalar: kompyuterda sarlavha + halqa + izoh (13), telefonda faqat halqa va pastida bitta qator (M7)
const donutCard = "flex min-w-0 flex-col gap-4 max-md:items-center max-md:p-3 max-md:gap-3";
const donutTitle = "m-0 text-base font-extrabold lg:text-lg";

// "Testlar turi bo'yicha" (stats.bySource; kalit bo'lmasa — 0)
const BySourceCard = ({ stats, className }: { stats: UserStats; className?: string }) => {
  const { t } = useTranslation();
  const rows = SOURCE_ORDER.map((key) => ({ key, value: stats.bySource?.[key] ?? 0 }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = rows.reduce((s, r) => s + r.value, 0);
  const segments: DonutSegment[] = rows.map((r) => ({ key: r.key, value: r.value, className: SOURCE_COLORS[r.key].stroke }));
  const label = rows.map((r) => `${t(`statsPage.source.${r.key}`)}: ${r.value}`).join(", ");

  return (
    <Card className={cn(donutCard, className)}>
      <h2 className={cn(donutTitle, total > 0 && "max-md:sr-only")}>{t("statsPage.bySourceTitle")}</h2>
      {total > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-6">
            <Donut
              segments={segments}
              center={formatNumber(total)}
              caption={t("statsPage.testsUnit")}
              label={label}
              className="size-24 sm:size-28 md:size-32"
            />
            <ul className="m-0 flex min-w-36 flex-1 list-none flex-col gap-2 p-0 max-md:hidden">
              {rows.map((r) => (
                <li key={r.key} className="flex items-center gap-2.5 text-sm">
                  <span className={cn("size-3 flex-none rounded-sm", SOURCE_COLORS[r.key].dot)} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{t(`statsPage.source.${r.key}`)}</span>
                  <b className="font-extrabold">{formatNumber(r.value)}</b>
                </li>
              ))}
            </ul>
          </div>
          <span className="text-center text-xs font-semibold text-slate md:hidden">
            {t("statsPage.realExamsN", { count: stats.bySource?.exam ?? 0 })}
          </span>
        </>
      ) : (
        <p className="m-0 text-sm text-muted">{t("statsPage.bySourceEmpty")}</p>
      )}
    </Card>
  );
};

// "Javoblar": to'g'ri / xato halqasi (stats.correct, stats.wrong)
const AnswersCard = ({ stats, className }: { stats: UserStats; className?: string }) => {
  const { t } = useTranslation();
  const correct = stats.correct ?? 0;
  const wrong = stats.wrong ?? 0;
  const total = correct + wrong;
  const rate = total ? Math.round((correct / total) * 100) : null;

  return (
    <Card className={cn(donutCard, className)}>
      <h2 className={cn(donutTitle, total > 0 && "max-md:sr-only")}>{t("statsPage.answersTitle")}</h2>
      {total > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-6">
            <Donut
              segments={[
                { key: "correct", value: correct, className: "stroke-ok" },
                { key: "wrong", value: wrong, className: "stroke-[#F47174]" },
              ]}
              center={<span className="text-ok-text">{rate}%</span>}
              caption={t("statsPage.correctUnit")}
              label={`${formatNumber(correct)} ${t("statsPage.correctN")}, ${formatNumber(wrong)} ${t("statsPage.wrongN")}`}
              className="size-24 sm:size-28 md:size-32"
            />
            <dl className="m-0 flex flex-col gap-3 max-md:hidden">
              <div className="flex flex-col-reverse">
                <dt className="pt-1 text-[13px] text-muted">{t("statsPage.correctN")}</dt>
                <dd className="m-0 text-2xl leading-none font-extrabold">{formatNumber(correct)}</dd>
              </div>
              <div className="flex flex-col-reverse">
                <dt className="pt-1 text-[13px] text-muted">{t("statsPage.wrongN")}</dt>
                <dd className="m-0 text-2xl leading-none font-extrabold text-bad-text">{formatNumber(wrong)}</dd>
              </div>
            </dl>
          </div>
          <span className="text-center text-xs font-semibold text-slate md:hidden">
            {t("statsPage.answersOf", { correct: formatNumber(correct), total: formatNumber(total) })}
          </span>
        </>
      ) : (
        <p className="m-0 text-sm text-muted">{t("statsPage.answersEmpty")}</p>
      )}
    </Card>
  );
};

const GRID = [100, 75, 50, 25, 0];

// Tayyorlik grafigi — oxirgi 30 kun: chiziq ostida ko'k gradient, oxirgi nuqta — katta. 85% — "tayyor" chizig'i.
// Faqat sahifa ochilgan (hisoblangan) kunlar nuqta bo'ladi
const ReadinessChart = ({ data, className }: { data: Readiness; className?: string }) => {
  const { t } = useTranslation();
  const gradientId = useId();
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29).getTime();
  const span = 29 * 86_400_000;
  const points = data.history
    .map((p) => {
      const [y, m, d] = p.day.split("-").map(Number);
      const x = ((new Date(y, m - 1, d).getTime() - start) / span) * 100;
      return { x: Math.min(100, Math.max(0, x)), y: 100 - Math.min(100, Math.max(0, p.score)), day: p.day, score: p.score };
    })
    .sort((a, b) => a.x - b.x);
  const line = points.map((p) => `${p.x},${p.y}`).join(" ");
  const first = points[0];
  const last = points.at(-1);
  const change = data.change7d;
  const changeText = change !== null && change !== 0 ? (change > 0 ? `▲ +${change}` : `▼ ${change}`) : null;

  return (
    <Card className={cn("flex min-w-0 flex-col gap-5 max-sm:p-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-base font-extrabold lg:text-lg">
          <span className="lg:hidden">{t("statsPage.chartTitleShort")}</span>
          <span className="max-lg:hidden">{t("statsPage.chartTitle30")}</span>
        </h2>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-extrabold",
            change !== null && change < 0 ? "bg-bad-bg text-bad-text" : "bg-ok-bg text-ok-text",
            !changeText && "max-lg:hidden",
          )}
        >
          <span className="max-lg:hidden">
            {data.score}%{changeText && " · "}
          </span>
          {changeText}
        </span>
      </div>

      <div className="relative h-44 pl-9 sm:h-64 xl:h-72" role="img" aria-label={t("statsPage.chartLabel", { score: data.score })}>
        {GRID.map((g) => (
          <span key={g} className="absolute right-0 left-9 border-t border-line" style={{ top: `${100 - g}%` }}>
            <span className="absolute -top-2.5 -left-9 w-7 text-xs text-muted">{g}</span>
          </span>
        ))}
        <span className="absolute right-0 left-9 border-t-2 border-dashed border-ok/60" style={{ top: `${100 - READY_AT}%` }}>
          <span className="absolute -top-6 right-2 text-xs font-semibold text-ok-text">{t("statsPage.readyLine", { ready: READY_AT })}</span>
        </span>
        <div className="absolute inset-y-0 right-0 left-9">
          {points.length > 1 && first && last && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2F6BFF" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#2F6BFF" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <polygon points={`${first.x},100 ${line} ${last.x},100`} fill={`url(#${gradientId})`} />
              <polyline points={line} fill="none" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-[#2F6BFF]" />
            </svg>
          )}
          {last && (
            <span
              title={`${last.day}: ${last.score}%`}
              className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#2F6BFF]"
              style={{ left: `${last.x}%`, top: `${last.y}%` }}
            />
          )}
        </div>
        {points.length < 2 && (
          <span className="absolute inset-x-9 top-1/2 -translate-y-1/2 text-center text-sm text-muted">{t("statsPage.chartEmpty")}</span>
        )}
      </div>
    </Card>
  );
};

// Mavzular xaritasi (13, M7): radar (eng ko'p ishlangan 8 mavzu) va "Sust mavzularni mashq qilish" —
// eng sust mavzu bo'yicha mashq testi (readiness.weakTopics, bo'lmasa — 80% dan past eng sust mavzu)
const TopicMapCard = ({ stats, readiness, className }: { stats: UserStats; readiness?: Readiness; className?: string }) => {
  const { t } = useTranslation();
  const { start, isPending } = useStartAttempt();
  const topics = radarTopics(stats.topics);
  const weakest =
    readiness?.weakTopics[0] ??
    [...stats.topics].filter((x) => x.answered >= 5 && x.correctRate < 80).sort((a, b) => a.correctRate - b.correctRate)[0];

  return (
    <Card className={cn("flex min-w-0 flex-col gap-4 max-sm:p-4", className)}>
      <h2 className="m-0 text-base font-extrabold lg:text-lg">{t("dash.topicMap")}</h2>
      <div className="flex flex-1 items-center justify-center">
        {topics.length >= 3 ? (
          <Radar topics={topics} />
        ) : (
          <p className="m-0 text-center text-sm text-muted">{topics.length ? t("dash.topicMapFew") : t("dash.topicsEmpty")}</p>
        )}
      </div>
      {weakest && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => start({ source: "topic", mode: "practice", topicId: weakest.id })}
          title={`${weakest.name} · ${weakest.correctRate}%`}
          className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white disabled:opacity-60 lg:self-start lg:border lg:border-line lg:bg-white lg:text-ink lg:hover:border-navy"
        >
          <TargetIcon size={16} />
          {isPending ? t("common.starting") : t("statsPage.practiceWeak")}
        </button>
      )}
    </Card>
  );
};
