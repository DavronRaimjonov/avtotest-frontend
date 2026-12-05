"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExamMode, TestSize } from "@/@types";
import { InfoIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { useGuestLimits } from "@/hooks/useGuestLimits";
import { useMetaQuery } from "@/hooks/useQuery";
import { EXAM_MODES, PRACTICE_HINT_COUNT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { useStartAttempt } from "@/request/mutation";
import { focusRing, Segmented } from "../parts";

// /meta kelguncha (API-app.md 2.2 testSizes). 500 talik hajm faqat backend testSizes'da kelsa chiqadi
export const DEFAULT_TEST_SIZES: TestSize[] = [
  { count: 20, timeLimitMin: 25, maxMistakes: 2 },
  { count: 50, timeLimitMin: 60, maxMistakes: 5 },
  { count: 100, timeLimitMin: 120, maxMistakes: 10 },
  { count: 200, timeLimitMin: 240, maxMistakes: 20 },
];

export const RANDOM_PANEL_ID = "random-test";

// Mobil plitkadagi vaqt: 60 → "60 daq", 120 → "2 soat" (M8)
const useShortTime = () => {
  const { t } = useTranslation();
  return (minutes: number) =>
    minutes >= 120 && minutes % 60 === 0
      ? t("testsHub.random.hoursShort", { n: minutes / 60 })
      : t("testsHub.random.minutesShort", { n: minutes });
};

// Tasodifiy test (dizayn 37, pastki panel): sarlavha, hajmlar, Mashq / Imtihon va "Boshlash" bir qatorda.
// Mobilda (M8): "TASODIFIY TEST" yorlig'i, hajm plitkalari (son + vaqt), ostida rejim va "Boshlash".
// Savollar takrorlanmaydi (backend). Mehmonga faqat 20 talik — kattasida "Kirish kerak" oynasi (useStartAttempt ichida)
export const RandomPanel = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const shortTime = useShortTime();
  const { data: meta } = useMetaQuery();
  const sizes = meta?.testSizes?.length ? meta.testSizes : DEFAULT_TEST_SIZES;
  const [count, setCount] = useState(sizes[0].count);
  const [mode, setMode] = useState<ExamMode>("practice");
  const { start, isPending } = useStartAttempt();
  const { locked } = useGuestLimits();
  const body = { source: "random" as const, mode, count };
  const isLocked = locked(body);

  // 500 talik (600 daqiqa) — mashq rejimi tavsiya etiladi (API-app.md 2.6.5)
  const selected = sizes.find((s) => s.count === count);
  const showHint = !!selected && selected.count >= PRACTICE_HINT_COUNT;

  return (
    <section
      id={RANDOM_PANEL_ID}
      tabIndex={-1}
      aria-labelledby="random-test-title"
      className={cn(
        "flex scroll-mt-6 flex-col gap-3 outline-none lg:flex-row lg:flex-wrap lg:items-center lg:gap-5 lg:rounded-3xl lg:border lg:border-line lg:bg-white lg:p-6",
        className,
      )}
    >
      <h2
        id="random-test-title"
        className="m-0 text-xs font-extrabold tracking-wider text-muted uppercase lg:w-24 lg:text-lg lg:leading-tight lg:tracking-normal lg:text-ink lg:normal-case"
      >
        {t("testsHub.random.title")}
      </h2>

      <div
        role="group"
        aria-label={t("testsHub.random.size")}
        className={cn(
          "grid gap-2 lg:flex lg:flex-wrap lg:gap-3",
          sizes.length >= 5 ? "grid-cols-5" : "grid-cols-4",
        )}
      >
        {sizes.map((s) => {
          const on = s.count === count;
          const lock = locked({ source: "random", mode, count: s.count });
          const isNew = s.count >= PRACTICE_HINT_COUNT;
          return (
            <button
              key={s.count}
              type="button"
              aria-pressed={on}
              onClick={() => setCount(s.count)}
              className={cn(
                "relative flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-white px-1 py-2 text-center text-ink transition-colors lg:min-h-20 lg:px-4",
                focusRing,
                on ? "border-2 border-navy" : "border border-line hover:border-navy",
              )}
            >
              {lock && (
                <LockIcon size={12} strokeWidth={2.6} className="absolute top-2 right-2 text-subtle" aria-hidden />
              )}
              <span className="flex items-baseline gap-1">
                <b className="text-lg font-extrabold tabular-nums lg:text-xl">{s.count}</b>
                <span className="text-[13px] text-muted max-lg:hidden">{t("testsHub.random.questions")}</span>
              </span>
              <span className="text-[11px] leading-snug whitespace-nowrap text-muted min-[360px]:text-xs lg:hidden">{shortTime(s.timeLimitMin)}</span>
              <span className="text-xs leading-snug whitespace-nowrap text-muted max-lg:hidden">
                {t("testsHub.random.limits", { minutes: s.timeLimitMin, mistakes: s.maxMistakes })}
              </span>
              {isNew && (
                <span className="mt-1 inline-flex h-5 items-center rounded-full bg-ok-bg px-2 text-[11px] font-extrabold text-ok-text max-lg:hidden">
                  {t("testsHub.random.new")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {showHint && (
        <p
          role="status"
          className="m-0 flex items-start gap-2 rounded-2xl bg-tint-blue px-4 py-3 text-[13px] leading-snug text-navy-2 lg:order-last lg:w-full"
        >
          <InfoIcon size={16} className="mt-px flex-none" />
          {t("testsHub.random.practiceHint", { count: selected.count, minutes: selected.timeLimitMin })}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:contents">
        <Segmented
          label={t("testsHub.mode")}
          value={mode}
          onChange={setMode}
          className="border border-line bg-white sm:flex-1 lg:ml-auto lg:flex-none"
          itemClassName="min-h-10 px-5"
          options={EXAM_MODES.map((m) => ({ value: m, label: t(`testsHub.modes.${m}`) }))}
        />
        <button
          type="button"
          disabled={isPending}
          onClick={() => start(body)}
          className={cn(
            "btn-hover flex h-11 items-center justify-center gap-2 rounded-2xl bg-navy px-6 text-sm font-extrabold whitespace-nowrap text-white disabled:opacity-60",
            focusRing,
          )}
        >
          {isLocked ? <LockIcon size={16} strokeWidth={2.4} /> : <PlayIcon size={16} />}
          {isPending ? t("common.starting") : t("testsHub.start")}
        </button>
      </div>
    </section>
  );
};
