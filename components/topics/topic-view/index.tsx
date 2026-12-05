"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Topic } from "@/@types";
import { PageContainer } from "@/components/layout/page-header";
import {
  ErrorBox,
  focusRing,
  formatCount,
  percentTone,
  ProgressBar,
  Segmented,
} from "@/components/tests-hub/parts";
import { BookIcon, ChevronLeftIcon, ChevronRightIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useGuestLimits } from "@/hooks/useGuestLimits";
import { useStatsQuery, useTopicsQuery } from "@/hooks/useQuery";
import { MAX_TEST_COUNT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { TopicMnemonics } from "../topic-mnemonics";

// "all" — mavzudagi barcha savollar (backend bir testga ko'pi bilan 200 ta beradi)
type CountOption = 10 | 20 | "all";

// Mavzu ichida (dizayn 10): progress, savollar sonini tanlash, "Mashq qilish" va mnemonika kartochkalari
export const TopicView = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const topics = useTopicsQuery();
  const topic = topics.data?.find((x) => String(x.id) === id);

  return (
    <PageContainer>
      {/* Dizayn 10: faqat "Mavzular › nom" (tepada til/avatar yo'q) */}
      <nav aria-label={t("topicsPage.breadcrumb")} className="min-w-0">
          <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-sm">
            <li>
              <Link href={ROUTES.topics} className="text-muted no-underline hover:text-ink">
                {t("topicsPage.title")}
              </Link>
            </li>
            <li aria-hidden="true" className="text-subtle">
              <ChevronRightIcon size={14} />
            </li>
            <li aria-current="page" className="min-w-0 font-semibold break-words text-ink">
              {topic?.name ?? (topics.isPending ? "…" : t("topicsPage.notFound"))}
            </li>
          </ol>
      </nav>

      {topics.isError && !topics.data ? (
        <ErrorBox text={t("topicsPage.loadError")} onRetry={() => topics.refetch()} />
      ) : topics.isPending ? (
        <div className="h-36 animate-pulse rounded-3xl bg-soft" aria-hidden="true" />
      ) : !topic ? (
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
          <h1 className="m-0 text-xl font-extrabold">{t("topicsPage.notFound")}</h1>
          <Link
            href={ROUTES.topics}
            className={cn("flex h-11 items-center justify-center gap-2 rounded-2xl bg-navy px-5 text-sm font-bold text-white no-underline", focusRing)}
          >
            <ChevronLeftIcon size={18} />
            {t("topicsPage.backToList")}
          </Link>
        </div>
      ) : (
        <>
          <TopicHero key={topic.id} topic={topic} />
          <TopicMnemonics topic={topic} />
        </>
      )}
    </PageContainer>
  );
};

const TopicHero = ({ topic }: { topic: Topic }) => {
  const { t } = useTranslation();
  const { data: stats, isLoading: statsLoading } = useStatsQuery();
  const { start, isPending } = useStartAttempt();
  const { locked } = useGuestLimits();
  const stat = stats?.topics.find((s) => s.id === topic.id);
  const rate = stat?.answered ? Math.round(stat.correctRate) : null;

  const options: CountOption[] = [
    ...([10, 20] as const).filter((n) => n < topic.questionCount),
    "all",
  ];
  const [choice, setChoice] = useState<CountOption>(options.includes(20) ? 20 : options[0]);
  const count = choice === "all" ? Math.min(topic.questionCount, MAX_TEST_COUNT) : choice;
  const body = { source: "topic" as const, topicId: topic.id, mode: "practice" as const, count };
  const isLocked = locked(body);
  const empty = topic.questionCount === 0;

  return (
    <section className="flex flex-col gap-5 rounded-3xl border border-line bg-white p-4 sm:p-6 xl:flex-row xl:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-5">
        <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-tint-yellow text-tint-yellow-fg sm:size-16">
          <BookIcon size={26} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <h1 className="m-0 text-xl leading-tight font-extrabold tracking-tight break-words text-ink lg:text-2xl">{topic.name}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {statsLoading ? (
              <span className="h-3 w-48 animate-pulse rounded-full bg-soft" aria-hidden="true" />
            ) : (
              rate != null && (
                <span className="flex min-w-40 flex-1 items-center gap-3 sm:max-w-80">
                  <ProgressBar value={rate} tone={percentTone(rate)} className="h-2.5" label={t("topicsPage.progress", { name: topic.name })} />
                  <b className="text-base text-ink tabular-nums">{rate}%</b>
                </span>
              )
            )}
            <span className="text-[13px] text-muted">
              {t("topicsPage.questions", { count: topic.questionCount, n: formatCount(topic.questionCount) })}
              {stat?.answered ? ` · ${t("topicsPage.answered", { count: stat.answered })}` : ""}
            </span>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
        <Segmented
          label={t("topicsPage.count")}
          value={choice}
          onChange={setChoice}
          className="sm:flex-1 xl:flex-none"
          itemClassName="min-h-10 px-4"
          options={options.map((o) => ({
            value: o,
            label: o === "all" ? t("topicsPage.all") : o,
            disabled: empty,
          }))}
        />
        <button
          type="button"
          disabled={isPending || empty}
          onClick={() => start(body)}
          className={cn(
            "btn-hover flex h-12 items-center justify-center gap-2 rounded-2xl bg-navy px-6 text-sm font-extrabold whitespace-nowrap text-white disabled:opacity-60",
            focusRing,
          )}
        >
          {isLocked ? <LockIcon size={16} strokeWidth={2.4} /> : <PlayIcon size={16} />}
          {isPending ? t("common.starting") : t("topicsPage.practice")}
        </button>
      </div>
    </section>
  );
};
