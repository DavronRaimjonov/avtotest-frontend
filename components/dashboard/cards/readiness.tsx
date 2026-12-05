"use client";

import { useTranslation } from "react-i18next";
import type { Readiness, ReadinessLevel, ReadinessTip, StartAttemptBody } from "@/@types";
import { ArrowRightIcon, CheckIcon, ClockIcon, PlayIcon, RepeatIcon } from "@/components/ui/icons";
import { useReadinessQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { useStartAttempt } from "@/request/mutation";
import { DiceIcon, TargetIcon } from "../icons";
import { ReadinessRing } from "../ring";
import { ErrorBox, Skeleton } from "../ui";

// "Imtihonga tayyor" darajasi (85+) — shkala: <50 past · 50–69 o'rta · 70–84 yaxshi · 85+ tayyor
const READY_SCORE = 85;

// Daraja belgisi to'q ko'k fonda
const LEVEL_PILL_DARK: Record<ReadinessLevel, string> = {
  low: "bg-bad/20 text-[#FF9C9C]",
  medium: "bg-accent/15 text-accent",
  good: "bg-[#2F6BFF]/25 text-[#A9C1FF]",
  ready: "bg-ok/20 text-[#6EE7A0]",
};

const pillClass = "rounded-full px-2.5 py-1 text-sm font-bold";

export const LevelPill = ({ level }: { level: ReadinessLevel }) => {
  const { t } = useTranslation();
  return <span className={cn(pillClass, LEVEL_PILL_DARK[level])}>{t(`dash.level.${level}`)}</span>;
};

// Haftalik o'zgarish (change7d — ball): "▲ +9 · hafta" (short — "▲ +9")
export const ChangePill = ({ value, short }: { value: number | null; short?: boolean }) => {
  const { t } = useTranslation();
  if (value === null || value === 0) return null;
  const up = value > 0;
  return (
    <span className={cn(pillClass, up ? "bg-ok/15 text-[#6EE7A0]" : "bg-bad/20 text-[#FF9C9C]")}>
      {up ? `▲ +${value}` : `▼ ${value}`}
      {!short && ` · ${t("dash.week")}`}
    </span>
  );
};

// «Imtihonga tayyor» darajasigacha yana N% (85+ — "Imtihonga tayyorsiz!")
export const toReadyText = (t: ReturnType<typeof useTranslation>["t"], score: number, short?: boolean) =>
  score >= READY_SCORE ? t("dash.readyNow") : t(short ? "dash.toReadyShort" : "dash.toReady", { count: READY_SCORE - score });

// Maslahat qaysi testni boshlaydi (keep_going — tugmasiz). exam va review tarifsizga paywall ochadi (useStartAttempt)
const tipTest = (tip: ReadinessTip): StartAttemptBody | null => {
  switch (tip.code) {
    case "take_exam":
      return { source: "exam", mode: "exam" };
    case "review_due":
      return { source: "review", mode: "practice", count: tip.params.count };
    case "weak_topic":
      return { source: "topic", mode: "practice", topicId: tip.params.topicId };
    case "low_coverage":
      return { source: "random", mode: "practice" };
    default:
      return null;
  }
};

const TIP_ICON = {
  review_due: RepeatIcon,
  take_exam: ClockIcon,
  weak_topic: TargetIcon,
  low_coverage: DiceIcon,
  keep_going: CheckIcon,
} as const;

// To'q ko'k kartadagi ikonka rangi
const TIP_TONE_DARK = {
  review_due: "text-accent",
  take_exam: "text-white",
  weak_topic: "text-[#FF9C9C]",
  low_coverage: "text-[#A9C1FF]",
  keep_going: "text-[#6EE7A0]",
} as const;

// Telefondagi oq qatorda ikonka katagi
const TIP_TILE = {
  review_due: "bg-tint-blue text-navy-2",
  take_exam: "bg-navy text-accent",
  weak_topic: "bg-tint-red text-bad",
  low_coverage: "bg-soft text-navy",
  keep_going: "bg-ok-bg text-ok-text",
} as const;

const TIP_ACTION_ICON = {
  review_due: RepeatIcon,
  take_exam: PlayIcon,
  weak_topic: TargetIcon,
  low_coverage: PlayIcon,
  keep_going: PlayIcon,
} as const;

const tipParams = (tip: ReadinessTip) => ("params" in tip ? tip.params : {});

// 3 tagacha maslahat; yo'q bo'lsa — "Zo'r! Shu tempda davom eting"
const tipsOf = (readiness: Readiness | undefined): ReadinessTip[] => {
  const tips = readiness?.tips.slice(0, 3) ?? [];
  return tips.length ? tips : [{ code: "keep_going" }];
};

// Kompyuter (dizayn 01): to'liq kenglikdagi to'q ko'k karta — chapda tayyorlik aylanasi, daraja va 3 qism;
// o'ngda (vertikal chiziq bilan ajratilgan) "Bugun nima qilish kerak"
export const ReadinessHero = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useReadinessQuery();
  if (isPending) return <Skeleton className="h-90" />;
  if (isError) return <ErrorBox text={t("readiness.loadError")} onRetry={() => refetch()} />;

  const { exam, accuracy, coverage } = data.components;
  const parts = [
    { key: "exam", label: t("statsPage.partExam"), part: exam, bar: "bg-[#5B8CFF]" },
    { key: "accuracy", label: t("readiness.accuracy"), part: accuracy, bar: "bg-[#34D27B]" },
    { key: "coverage", label: t("statsPage.partCoverage"), part: coverage, bar: "bg-accent" },
  ];

  return (
    <section
      aria-label={t("readiness.title")}
      className="flex flex-col gap-8 rounded-3xl bg-navy p-5 text-white sm:p-6 xl:flex-row xl:items-center xl:gap-10 xl:px-10"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <ReadinessRing
          value={data.score}
          label={t("dash.readinessShort")}
          className="size-40 self-center xl:size-44"
          valueClassName="text-[28px]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-bold tracking-wider text-pale uppercase">{t("dash.readinessLabel")}</span>
              <LevelPill level={data.level} />
              <ChangePill value={data.change7d} />
            </div>
            <b className="text-xl leading-snug font-bold tracking-tight lg:text-2xl">{toReadyText(t, data.score)}</b>
            {!data.enoughData && <span className="text-sm text-pale">{t("readiness.estimate")}</span>}
          </div>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {parts.map(({ key, label, part, bar }) => (
              <li
                key={key}
                className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[170px_minmax(0,1fr)_44px]"
              >
                <span className="truncate text-sm text-pale max-sm:col-span-2">
                  {label} · {Math.round(part.weight * 100)}%
                </span>
                <span className="block h-2 overflow-hidden rounded-full bg-white/12" aria-hidden="true">
                  <span className={cn("block h-full rounded-full", bar)} style={{ width: `${Math.min(100, part.score)}%` }} />
                </span>
                <b className="text-right text-sm font-bold">{part.score}%</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <span className="h-px flex-none bg-white/12 xl:h-auto xl:w-px xl:self-stretch" aria-hidden="true" />
      <div className="flex flex-col gap-3 xl:w-110 xl:flex-none">
        <h2 className="m-0 text-sm font-bold tracking-wider text-pale uppercase">{t("dash.todayTitle")}</h2>
        <TipRowsDark tips={tipsOf(data)} />
      </div>
    </section>
  );
};

// Kompyuter: to'q qatorlar (ikonka + matn + oq tugma)
const TipRowsDark = ({ tips }: { tips: ReadinessTip[] }) => {
  const { t } = useTranslation();
  const { start, isPending } = useStartAttempt();
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {tips.map((tip) => {
        const body = tipTest(tip);
        const Icon = TIP_ICON[tip.code];
        const ActionIcon = TIP_ACTION_ICON[tip.code];
        return (
          <li key={tip.code} className="flex min-h-16 items-center gap-3 rounded-2xl bg-white/6 px-4 py-3">
            <Icon size={20} className={cn("flex-none", TIP_TONE_DARK[tip.code])} />
            <span className="min-w-0 flex-1 text-sm leading-snug font-semibold">
              {t(`dash.tips.${tip.code}.text`, tipParams(tip))}
            </span>
            {body && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => start(body)}
                className="btn-hover flex h-10 flex-none items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-navy disabled:opacity-60"
              >
                <ActionIcon size={16} />
                {t(`dash.tips.${tip.code}.action`)}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};

// Telefon (dizayn M1): "BUGUN NIMA QILISH KERAK" — oq qatorlar, butun qator bosiladi
export const TodayTips = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useReadinessQuery();
  const { start, isPending: starting } = useStartAttempt();
  if (isPending) return <Skeleton className="h-60" />;
  if (isError) return <ErrorBox text={t("readiness.loadError")} onRetry={() => refetch()} />;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="today-tips-title">
      <h2 id="today-tips-title" className="m-0 text-sm font-bold tracking-wider text-muted uppercase">
        {t("dash.todayTitle")}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {tipsOf(data).map((tip) => {
          const body = tipTest(tip);
          const Icon = TIP_ICON[tip.code];
          const params = tipParams(tip);
          const content = (
            <>
              <span className={cn("ico flex size-12 flex-none items-center justify-center rounded-2xl", TIP_TILE[tip.code])}>
                <Icon size={22} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <b className="text-sm leading-snug font-bold">
                  {t(tip.code === "take_exam" ? "dash.tips.take_exam.title" : `dash.tips.${tip.code}.text`, params)}
                </b>
                <span className="text-sm text-muted">{t(`dash.tips.${tip.code}.sub`)}</span>
              </span>
              {body && <ArrowRightIcon size={18} className="flex-none text-subtle" />}
            </>
          );
          const rowClass = "flex w-full items-center gap-4 rounded-3xl border border-line bg-white px-4 py-3.5 text-left text-ink";
          return (
            <li key={tip.code}>
              {body ? (
                <button type="button" disabled={starting} onClick={() => start(body)} className={cn(rowClass, "lift disabled:opacity-60")}>
                  {content}
                </button>
              ) : (
                <div className={rowClass}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/* ---------------- Davom ettiring · Aqlli takrorlash · Faollik ---------------- */
