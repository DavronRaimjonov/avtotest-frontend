"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MistakeItem } from "@/@types";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { AnswerPill, ListFooter, LoginRequired, useQuestionList } from "@/components/question-list";
import { QuestionDetails } from "@/components/question-list/question-details";
import { reviewWhenShort } from "@/components/review/when";
import { LockIcon, PlayIcon, RepeatIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { EmptyState, QueryError, Skeleton, stateBtn } from "@/components/ui/states";
import { useMistakesQuery, useReviewQuery } from "@/hooks/useQuery";
import { MAX_TEST_COUNT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useRemoveMistakeMutation, useStartAttempt } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { usePaywallStore } from "@/store/paywall.store";

// /mistakes — xato qilingan savollar (GET /me/mistakes). Tepada to'q ko'k blok: nechta savol o'rganilmoqda,
// bugun takrorlash / o'rganildi (GET /me/review), "Xatolarni yechish" (source: "mistakes") va
// "Takrorlash (N)" (source: "review", Pro). Qatorda: javoblar, takrorlash bosqichi (1/3), keyingi sana, olib tashlash
export const Mistakes = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const query = useMistakesQuery();
  const remove = useRemoveMistakeMutation();
  const { items, total, sentinel } = useQuestionList(query);

  return (
    <PageContainer>
      <PageHeader title={t("mistakes.title")} subtitle={t("mistakesPage.subtitle")} />

      {!hasSession ? (
        <LoginRequired />
      ) : query.isError ? (
        <QueryError error={query.error} onRetry={() => query.refetch()} />
      ) : query.isPending ? (
        <div className="flex flex-col gap-6" aria-busy="true">
          <Skeleton className="h-40 rounded-3xl lg:h-28" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title={t("mistakesPage.emptyTitle")}
          text={t("mistakesPage.emptyText")}
          action={
            <Link href={ROUTES.tests} className={stateBtn}>
              <PlayIcon size={16} />
              {t("mistakesPage.startTest")}
            </Link>
          }
        />
      ) : (
        <>
          <Hero total={total} />
          <ul
            aria-label={t("mistakesPage.list")}
            className="m-0 flex list-none flex-col rounded-3xl border border-line bg-white px-4 py-1 sm:px-6"
          >
            {items.map((item) => (
              <MistakeRow key={item.id} item={item} onRemove={() => remove.mutate(item.id)} />
            ))}
          </ul>
          <ListFooter query={query} sentinel={sentinel} />
        </>
      )}
    </PageContainer>
  );
};

const Hero = ({ total }: { total: number }) => {
  const { t } = useTranslation();
  const review = useReviewQuery();
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  const { start, isPending, variables } = useStartAttempt();
  const loading = (source: "mistakes" | "review") => isPending && variables?.source === source;
  const data = review.data;
  // O'rganilayotganlar soni — /me/review dan (ro'yxat bilan bir xil), kelmasa ro'yxat total'i
  const learning = data?.learning ?? total;
  const due = data?.dueNow ?? 0;

  const onReview = () => {
    if (!data) return;
    if (data.locked) openPaywall("smart_review");
    else start({ source: "review", mode: "practice", count: Math.min(due, MAX_TEST_COUNT) });
  };

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-navy p-4 text-white sm:p-6 lg:flex-row lg:items-center lg:gap-6 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-6">
        <b className="text-2xl leading-none font-extrabold text-accent tabular-nums lg:text-[32px]">{learning}</b>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-base leading-snug font-extrabold lg:text-lg">{t("mistakesPage.learning", { count: learning })}</span>
          {data && (
            <span className="text-[13px] leading-snug text-pale lg:text-sm">
              {t("mistakesPage.dueToday", { count: data.dueNow })} · {t("mistakesPage.learned", { count: data.learned })}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          disabled={isPending}
          onClick={() => start({ source: "mistakes", mode: "practice", count: Math.min(total, MAX_TEST_COUNT) })}
          className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-navy disabled:opacity-60"
        >
          <PlayIcon size={14} />
          {loading("mistakes") ? t("common.starting") : t("mistakesPage.solve")}
        </button>
        {data && (
          <button
            type="button"
            disabled={isPending || (!data.locked && due === 0)}
            onClick={onReview}
            title={!data.locked && due === 0 ? t("mistakesPage.noReview") : undefined}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-white/10 px-5 text-sm font-extrabold text-white hover:bg-white/15 disabled:opacity-50"
          >
            {data.locked ? <LockIcon size={16} /> : <RepeatIcon size={16} />}
            {loading("review") ? t("common.starting") : t("mistakesPage.review", { count: due })}
          </button>
        )}
      </div>
    </section>
  );
};

const MistakeRow = ({ item, onRemove }: { item: MistakeItem; onRemove: () => void }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panelId = `mistake-${item.id}`;
  const mine = item.myAnswerId != null ? item.answers.find((a) => a.id === item.myAnswerId) : undefined;
  const correct = item.answers.find((a) => a.id === item.correctAnswerId);

  return (
    <li className="border-t border-line py-4 first:border-t-0 lg:py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <p className={cn("m-0 text-sm leading-snug font-bold break-words text-ink lg:text-[15px]", !open && "line-clamp-3")}>{item.text}</p>
          <div className="flex flex-wrap gap-2">
            {mine && <AnswerPill tone="bad" label={t("questions.yourAnswer")} text={mine.text} />}
            {correct && <AnswerPill tone="ok" label={t("mistakesPage.correct")} text={correct.text} />}
          </div>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="-my-2 self-start py-2 text-xs font-bold text-navy-2 hover:underline"
          >
            {open ? t("mistakesPage.hide") : t("mistakesPage.show")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:flex-none sm:flex-col sm:items-end sm:gap-2">
          <ReviewStep item={item} />
          <span className="rounded-full bg-bad-bg px-2.5 py-1 text-xs font-bold whitespace-nowrap text-bad-text">
            {t("mistakes.wrongCount", { count: item.wrongCount })}
          </span>
          <button type="button" onClick={onRemove} className="-my-2 py-2 text-xs font-semibold text-subtle hover:text-bad-text hover:underline">
            {t("mistakesPage.remove")}
          </button>
        </div>
      </div>
      {open && <QuestionDetails id={panelId} item={item} myAnswerId={item.myAnswerId} />}
    </li>
  );
};

// Aqlli takrorlash bosqichi: 3 ta nuqta (o'tilganlari yashil), "1/3 · 3 kundan keyin"
const ReviewStep = ({ item }: { item: MistakeItem }) => {
  const { t } = useTranslation();
  const steps = Math.max(item.reviewSteps, 1);
  const label = t("review.step", { step: item.reviewStep, total: steps });
  return (
    <span className="flex items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
      <span className="flex gap-1.5" role="img" aria-label={label}>
        {Array.from({ length: steps }, (_, i) => (
          <span key={i} className={cn("size-2.5 rounded-full", i < item.reviewStep ? "bg-ok" : "bg-line")} />
        ))}
      </span>
      <span className="text-xs font-semibold text-slate tabular-nums">
        {item.reviewStep}/{steps}
        {item.dueAt && <> · {reviewWhenShort(item.dueAt, t)}</>}
      </span>
    </span>
  );
};
