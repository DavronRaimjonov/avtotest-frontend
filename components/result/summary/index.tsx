"use client";

import { useTranslation } from "react-i18next";
import type { ResultData } from "@/@types";
import { CheckIcon, HomeIcon, PlusIcon, RetryIcon, XIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";

const R = 84;
const CIRC = 2 * Math.PI * R;

export type RingTone = "ok" | "warn" | "bad";

// O'tdi — yashil; 3-xato yoki vaqt tugadi — qizil; oxirigacha ishlab o'tolmadi — to'q sariq ("Yana ozgina")
export const resultTone = (r: Pick<ResultData, "passed" | "finishReason">): RingTone =>
  r.passed ? "ok" : r.finishReason === "completed" ? "warn" : "bad";

const toneClass: Record<RingTone, { badge: string; text: string; stroke: string }> = {
  ok: { badge: "bg-ok-bg text-ok-text", text: "text-ok-text", stroke: "var(--color-ok)" },
  warn: { badge: "bg-warn-bg text-warn-text", text: "text-warn-text", stroke: "var(--color-warn)" },
  bad: { badge: "bg-bad-bg text-bad-text", text: "text-bad-text", stroke: "var(--color-bad)" },
};

// Kompyuterdagi to'q ko'k kartada (dizayn 06) — ochroq ranglar
const darkTone: Record<RingTone, { badge: string; text: string }> = {
  ok: { badge: "lg:bg-ok/20 lg:text-ok-line", text: "lg:text-ok-line" },
  warn: { badge: "lg:bg-warn/20 lg:text-warn", text: "lg:text-warn" },
  bad: { badge: "lg:bg-bad/20 lg:text-bad-line", text: "lg:text-bad-line" },
};

// hero — kirgan foydalanuvchi: kompyuterda to'q ko'k karta (06), telefonda kartasiz, markazda (M3);
// card — mehmon natijasi: oq karta (30)
type Variant = "hero" | "card";

export const ResultSummary = ({ result, variant }: { result: ResultData; variant: Variant }) => {
  const { t } = useTranslation();
  const { passed, correctCount, questionCount, percent, passPercent, finishReason, review } = result;
  const hero = variant === "hero";
  const tone = resultTone(result);
  const mistakes = review.filter((r) => r.myAnswerId !== null && !r.isCorrect).length;
  const unanswered = result.unansweredCount ?? review.filter((r) => r.myAnswerId === null).length;
  // 3-xatoda to'xtagan savol — oxirgi javob berilgan savol raqami
  const stoppedAt = Math.max(0, ...review.filter((r) => r.myAnswerId !== null).map((r) => r.number));
  const max = result.maxMistakes ?? 0;

  const title =
    finishReason === "mistakes_limit"
      ? t("resultUi.stoppedAt", { n: stoppedAt })
      : finishReason === "time_up"
        ? t("resultUi.timeUpTitle")
        : passed
          ? t("result.passedTitle")
          : t("resultUi.almost", { pass: passPercent });

  const text = [
    finishReason === "mistakes_limit" && t("resultUi.limitText", { max, n: max + 1 }),
    unanswered > 0 && t("resultUi.unansweredText", { count: unanswered }),
    finishReason !== "mistakes_limit" &&
      (passed
        ? mistakes
          ? t("result.passedTextMistakes", { count: mistakes })
          : t("result.passedText")
        : t("resultUi.failedText", { pass: passPercent })),
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className={cn(
        "flex min-w-0 flex-col items-center gap-4 text-center lg:flex-row lg:items-center lg:gap-10 lg:p-8 lg:text-left",
        hero
          ? "lg:rounded-3xl lg:bg-navy lg:text-white"
          : "rounded-3xl border border-line bg-white p-4 sm:p-6",
      )}
    >
      <ScoreRing correct={correctCount} total={questionCount} percent={percent} passed={passed} tone={tone} dark={hero} />

      <div className="flex w-full min-w-0 flex-1 flex-col items-center gap-3 lg:items-start">
        <span
          className={cn(
            "inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide uppercase",
            toneClass[tone].badge,
            hero && darkTone[tone].badge,
          )}
        >
          {passed ? <CheckIcon size={13} strokeWidth={3} /> : <XIcon size={13} strokeWidth={3} />}
          {passed ? t("resultUi.passed") : t("resultUi.failed")}
        </span>
        <h2
          className={cn(
            "m-0 text-xl leading-tight font-extrabold tracking-tight break-words text-ink lg:text-2xl",
            hero && "lg:text-white",
          )}
        >
          {title}
        </h2>

        {hero ? (
          // 06: "Tugash sababi: [Xatolar chegarasidan oshdi]" (telefonda — M3 da yo'q)
          <p className="m-0 flex flex-wrap items-center gap-2 text-sm font-bold text-white max-lg:hidden">
            {t("resultUi.reasonLabel")}
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-bold",
                finishReason === "completed" ? "bg-white/10 text-white" : "bg-bad text-white",
              )}
            >
              {t(`resultUi.reason.${finishReason}`)}
            </span>
          </p>
        ) : (
          // 30: oddiy kulrang matn
          <p className="m-0 text-sm text-muted">
            {t("resultUi.reasonLabel")} {t(`resultUi.reason.${finishReason}`)}
          </p>
        )}

        {text && (
          <p className={cn("m-0 max-w-2xl text-sm leading-relaxed text-muted", hero && "lg:text-white/75")}>
            {text}
          </p>
        )}

        {/* Telefonda (hero) tugmalar pastki panelda — ResultActions variant="bar" */}
        <ResultActions result={result} variant={variant} className={cn("pt-2", hero && "max-lg:hidden")} />
      </div>
    </section>
  );
};

const btn =
  "flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl px-5 text-center text-sm font-bold no-underline disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2";

// "Xatolarni qayta yechish" (mehmonda yoki xato yo'q bo'lsa — variantni qayta yechish), "Yangi test", "Bosh panel".
// hero — to'q kartada (oq asosiy tugma), card — oq kartada, bar — telefon pastki paneli (M3)
export const ResultActions = ({
  result,
  variant,
  className,
}: {
  result: ResultData;
  variant: Variant | "bar";
  className?: string;
}) => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const { start, isPending, variables } = useStartAttempt();
  const { variant: v, mode, review } = result;
  const onNavy = variant === "hero";
  const mistakes = review.filter((r) => r.myAnswerId !== null && !r.isCorrect).length;
  const unanswered = result.unansweredCount ?? review.filter((r) => r.myAnswerId === null).length;
  // Mehmonga "Xatolar ustida ishlash" yo'q (kirish kerak) — o'rniga variantni qayta yechish
  const canRetryMistakes = hasSession && mistakes + unanswered > 0;

  const primary = cn(
    btn,
    "btn-hover font-extrabold",
    onNavy ? "bg-white text-navy focus-visible:outline-white" : "bg-navy text-white focus-visible:outline-navy",
  );
  const secondary = cn(
    btn,
    onNavy
      ? "bg-white/10 text-white hover:bg-white/15 focus-visible:outline-white"
      : "border border-line bg-white text-ink hover:border-navy/30 focus-visible:outline-navy",
  );

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-3",
        variant !== "bar" && "sm:w-auto sm:flex-row sm:flex-wrap",
        className,
      )}
    >
      {canRetryMistakes ? (
        <button
          type="button"
          disabled={isPending}
          onClick={() => start({ source: "mistakes", mode: "practice" })}
          className={primary}
        >
          <RetryIcon size={16} />
          {isPending && variables?.source === "mistakes" ? t("common.starting") : t("resultUi.retryMistakes")}
        </button>
      ) : (
        v && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => start({ source: "variant", variantId: v.id, mode })}
            className={primary}
          >
            <RetryIcon size={16} />
            {isPending && variables?.source === "variant" ? t("common.starting") : t("result.retry")}
          </button>
        )
      )}
      <Link href={ROUTES.tests} className={secondary}>
        <PlusIcon size={16} />
        {t("resultUi.newTest")}
      </Link>
      {variant !== "bar" && (
        <Link href={ROUTES.home} className={cn(secondary, "max-sm:hidden")}>
          <HomeIcon size={16} />
          {t("resultUi.home")}
        </Link>
      )}
    </div>
  );
};

// Natija halqasi: o'rtada "14/20" va foiz (jamoaviy test natijasi ham ishlatadi).
// dark — kompyuterda to'q ko'k fonda (dizayn 06), telefonda oddiy
export const ScoreRing = ({
  correct,
  total,
  percent,
  passed,
  tone = passed ? "ok" : "bad",
  dark,
}: {
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
  tone?: RingTone;
  dark?: boolean;
}) => {
  const { t } = useTranslation();
  return (
    <div className="relative size-36 flex-none sm:size-40 lg:size-48">
      <svg viewBox="0 0 200 200" className="size-full" role="img" aria-label={t("result.ring", { total, correct })}>
        <circle cx="100" cy="100" r={R} fill="none" strokeWidth="16" className={cn("stroke-soft", dark && "lg:stroke-white/10")} />
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke={toneClass[tone].stroke}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={`${(Math.min(100, Math.max(0, percent)) / 100) * CIRC} ${CIRC}`}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className={cn("text-2xl leading-none font-extrabold tracking-tight text-ink lg:text-[32px]", dark && "lg:text-white")}>
          {correct}
          <span className={cn("text-base font-bold text-subtle lg:text-xl", dark && "lg:text-white/50")}>/{total}</span>
        </span>
        <span className={cn("mt-1.5 text-sm font-extrabold lg:text-base", toneClass[tone].text, dark && darkTone[tone].text)}>
          {percent}%
        </span>
      </div>
    </div>
  );
};
