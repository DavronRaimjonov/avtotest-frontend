"use client";

import { useTranslation } from "react-i18next";
import type { StudyPlan } from "@/@types";
import { CheckIcon, FlagIcon, PencilIcon, PlayIcon, RepeatIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { formatNumber, longDate } from "@/components/stats-page/utils";
import { useStudyPlanQuery } from "@/hooks/useQuery";
import { MAX_TEST_COUNT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { Card, ErrorBox, Skeleton } from "./ui";

const EXAM_DATE_HREF = `${ROUTES.profile}#exam-date`;

// Sarlavha: "46 kun qoldi" · "Imtihon bugun — omad!" · o'tib ketgan / sana yo'q — sana kiritish taklifi
const headline = (t: ReturnType<typeof useTranslation>["t"], daysLeft: number | null) => {
  if (daysLeft === null) return t("plan.setDate");
  if (daysLeft === 0) return t("plan.examToday");
  if (daysLeft < 0) return t("plan.examPassed");
  return t("plan.daysLeftBig", { count: daysLeft });
};

// Kunlik reja (GET /me/plan, dizayn 42): imtihongacha qolgan kunlar, kunlik maqsad, bugungi progress,
// "N ta savol ishlash" (tasodifiy test, qolgan savollar soni bilan) va takrorlanadigan xatolar.
// Sana yo'q yoki o'tib ketgan bo'lsa — profildagi "Imtihon sanasi"ga havola
export const StudyPlanCard = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useStudyPlanQuery();
  if (isPending) return <Skeleton className={cn("h-40", className)} />;
  if (isError) return <ErrorBox text={t("plan.loadError")} onRetry={() => refetch()} className={className} />;
  return <PlanBody plan={data} className={className} />;
};

const PlanBody = ({ plan, className }: { plan: StudyPlan; className?: string }) => {
  const { t } = useTranslation();
  const { start, isPending, variables } = useStartAttempt();
  const { daysLeft, today, dailyTarget, dueReview, examDate, remainingQuestions } = plan;
  const needsDate = daysLeft === null || daysLeft < 0;
  const target = Math.max(1, dailyTarget);
  const progress = Math.min(100, Math.round((today.answered / target) * 100));
  // Bugungi maqsadgacha qolgan savollar (POST /attempts count: 1–200)
  const left = Math.min(MAX_TEST_COUNT, Math.max(1, dailyTarget - today.answered));
  const starting = isPending && variables?.source === "random";

  return (
    <Card className={cn("flex flex-col gap-5 sm:p-8", className)} aria-labelledby="study-plan-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-muted uppercase">
          {today.done ? <CheckIcon size={16} strokeWidth={2.6} className="text-ok" /> : <FlagIcon size={16} />}
          {t("plan.label")}
        </span>
        {examDate && daysLeft !== null && daysLeft >= 0 && (
          <span className="rounded-full bg-tint-yellow px-3 py-1 text-sm font-extrabold text-tint-yellow-fg">
            {t("plan.examBadge", { date: longDate(examDate) })}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <h2 id="study-plan-title" className="m-0 text-2xl leading-tight font-extrabold tracking-tight sm:text-[28px]">
          {headline(t, daysLeft)}
        </h2>
        <span className={cn("text-[15px] sm:text-base", today.done ? "font-bold text-ok-text" : "text-muted")}>
          {today.done
            ? `${t("plan.done")} ✅`
            : needsDate
              ? t("plan.setDateHint")
              : t("plan.perDay", { target: dailyTarget, remaining: formatNumber(remainingQuestions) })}
        </span>
      </div>

      {!needsDate && (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3 text-base">
            <b className="font-extrabold">{t("plan.todayProgress", { answered: today.answered, target: dailyTarget })}</b>
            <span className="text-muted">{progress}%</span>
          </div>
          <span
            role="progressbar"
            aria-label={t("plan.todayProgress", { answered: today.answered, target: dailyTarget })}
            aria-valuemin={0}
            aria-valuemax={dailyTarget}
            aria-valuenow={Math.min(today.answered, dailyTarget)}
            className="block h-2.5 overflow-hidden rounded-full bg-soft"
          >
            <span
              className={cn("block h-full rounded-full transition-[width]", today.done ? "bg-ok" : "bg-accent")}
              style={{ width: `${progress}%` }}
            />
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {needsDate ? (
          <Link
            href={EXAM_DATE_HREF}
            className="btn-hover flex h-12 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-base font-extrabold text-white no-underline max-sm:w-full"
          >
            <PencilIcon size={16} />
            {daysLeft === null ? t("plan.setDate") : t("plan.newDate")}
          </Link>
        ) : (
          !today.done && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => start({ source: "random", mode: "practice", count: left })}
              className="btn-hover flex h-12 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-base font-extrabold text-white disabled:opacity-70 max-sm:w-full"
            >
              <PlayIcon size={16} />
              {starting ? t("common.starting") : t("plan.doQuestions", { count: left })}
            </button>
          )
        )}
        {dueReview > 0 && (
          <Link
            href={ROUTES.review}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line px-4 text-[15px] font-extrabold text-ink no-underline hover:border-navy max-sm:w-full"
          >
            <RepeatIcon size={16} />
            {t("plan.reviewN", { count: dueReview })}
          </Link>
        )}
      </div>
    </Card>
  );
};
