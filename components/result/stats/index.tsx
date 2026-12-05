"use client";

import { useTranslation } from "react-i18next";
import type { ResultData } from "@/@types";
import { cn, formatTime } from "@/lib/helpers";

// [6, 11, 18, 19, 20] → "6, 11, 18–20". Juda uzun bo'lsa qisqartiriladi: "6, 11, 18–20 … +7"
export const numberRanges = (nums: number[], limit = 4) => {
  const parts: string[] = [];
  const sorted = [...nums].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    const from = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i++;
    parts.push(from === sorted[i] ? String(from) : `${from}–${sorted[i]}`);
  }
  const rest = parts.length - limit;
  return rest > 0 ? `${parts.slice(0, limit).join(", ")} … +${rest}` : parts.join(", ");
};

// To'g'ri / haqiqiy xatolar / javobsiz / vaqt. wrongCount ga javobsizlar ham kiradi — xatolar review'dan sanaladi
export const ResultStats = ({ result, className }: { result: ResultData; className?: string }) => {
  const { t } = useTranslation();
  const answered = result.review.filter((r) => r.myAnswerId !== null);
  const mistakes = answered.filter((r) => !r.isCorrect).map((r) => r.number);
  const unanswered = result.review.filter((r) => r.myAnswerId === null).map((r) => r.number);

  const stats = [
    {
      label: t("resultUi.correct"),
      value: result.correctCount,
      tone: "text-ok-text",
      sub: t("resultUi.ofTotal", { count: answered.length }),
    },
    {
      label: t(unanswered.length ? "resultUi.realMistakes" : "resultUi.wrong"),
      value: mistakes.length,
      tone: "text-bad-text",
      sub: mistakes.length ? t("resultUi.questionsList", { list: numberRanges(mistakes) }) : "—",
    },
    {
      label: t("resultUi.unanswered"),
      value: unanswered.length,
      tone: "text-subtle",
      sub: unanswered.length ? t("resultUi.questionsList", { list: numberRanges(unanswered) }) : "—",
    },
    {
      label: t("resultUi.time"),
      value: result.durationSec == null ? "—" : formatTime(result.durationSec),
      tone: "text-ink",
      sub: result.timeLimitSec
        ? t("resultUi.ofLimit", { count: Math.round(result.timeLimitSec / 60) })
        : result.avgSecPerQuestion != null
          ? t("resultUi.avg", { sec: result.avgSecPerQuestion })
          : "—",
    },
  ];

  return (
    <section className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4", className)} aria-label={t("resultUi.statsLabel")}>
      {stats.map((s) => (
        <div key={s.label} className="flex min-w-0 flex-col gap-1 rounded-3xl border border-line bg-white p-4 lg:p-5">
          <span className="truncate text-[13px] font-bold text-muted">{s.label}</span>
          <b className={cn("text-xl leading-tight font-extrabold tabular-nums lg:text-2xl", s.tone)}>{s.value}</b>
          <span className="truncate text-xs text-muted lg:text-[13px]" title={s.sub}>
            {s.sub}
          </span>
        </div>
      ))}
    </section>
  );
};
