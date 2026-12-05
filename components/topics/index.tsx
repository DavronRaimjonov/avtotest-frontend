"use client";

import { useTranslation } from "react-i18next";
import type { Topic, UserStats } from "@/@types";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { ErrorBox, focusRing, formatCount, percentPill, percentTone, ProgressBar } from "@/components/tests-hub/parts";
import { BulbIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useStatsQuery, useTopicsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";

type TopicStat = UserStats["topics"][number];

// Eng sust mavzular birinchi, yechilmaganlar ("Yangi") oxirida, bo'sh mavzular eng oxirida
const sortTopics = (topics: Topic[], stats: Map<number, TopicStat>) =>
  [...topics].sort((a, b) => {
    if (!a.questionCount !== !b.questionCount) return a.questionCount ? -1 : 1;
    const sa = stats.get(a.id);
    const sb = stats.get(b.id);
    const ra = sa?.answered ? sa.correctRate : Infinity;
    const rb = sb?.answered ? sb.correctRate : Infinity;
    return ra - rb;
  });

// Mavzular (dizayn 09): har bir mavzu bo'yicha natija foizi va progress. Natijalar — /me/stats (kirganda)
export const Topics = () => {
  const { t } = useTranslation();
  const topics = useTopicsQuery();
  const stats = useStatsQuery();
  const byId = new Map((stats.data?.topics ?? []).map((s) => [s.id, s]));
  const list = topics.data ? sortTopics(topics.data, byId) : [];

  return (
    <PageContainer>
      <PageHeader
        title={t("topicsPage.title")}
        subtitle={topics.data ? t("topicsPage.subtitle", { count: topics.data.length }) : t("topicsPage.subtitleShort")}
      />

      {topics.isError && !topics.data ? (
        <ErrorBox text={t("topicsPage.loadError")} onRetry={() => topics.refetch()} />
      ) : topics.isPending ? (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4 xl:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="h-32 animate-pulse rounded-3xl bg-soft" />
          ))}
        </ul>
      ) : list.length === 0 ? (
        <p className="m-0 rounded-3xl border border-dashed border-line bg-white p-6 text-center text-sm text-muted">
          {t("topicsPage.empty")}
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4 xl:grid-cols-4">
          {list.map((topic, i) => (
            <TopicCard
              key={topic.id}
              topic={topic}
              stat={byId.get(topic.id)}
              statsLoading={stats.isLoading}
              style={{ animationDelay: `${i * 0.03}s` }}
            />
          ))}
        </ul>
      )}
    </PageContainer>
  );
};

const TopicCard = ({
  topic,
  stat,
  statsLoading,
  style,
}: {
  topic: Topic;
  stat?: TopicStat;
  statsLoading: boolean;
  style?: React.CSSProperties;
}) => {
  const { t } = useTranslation();
  const empty = topic.questionCount === 0;
  const rate = stat?.answered ? Math.round(stat.correctRate) : null;
  const mnemonics = topic.mnemonicCount ?? 0;

  const body = (
    <>
      <span className="flex items-start justify-between gap-3">
        <b className="min-w-0 text-base leading-snug break-words text-ink">{topic.name}</b>
        {statsLoading ? (
          <span className="h-6 w-12 flex-none animate-pulse rounded-full bg-soft" aria-hidden="true" />
        ) : (
          <span
            className={cn(
              "inline-flex h-6 flex-none items-center rounded-full px-2.5 text-xs font-extrabold",
              rate != null ? percentPill(rate) : "bg-tint-blue text-navy-2",
            )}
          >
            {rate != null ? `${rate}%` : t("topicsPage.new")}
          </span>
        )}
      </span>
      <span className="text-[13px] text-muted">
        {t("topicsPage.questions", { count: topic.questionCount, n: formatCount(topic.questionCount) })}
        {mnemonics > 0 && (
          <>
            {" · "}
            <BulbIcon size={14} className="inline-block align-[-2px] text-accent" />{" "}
            {t("mnemonic.topicCount", { n: mnemonics })}
          </>
        )}
      </span>
      <ProgressBar
        value={rate ?? 0}
        tone={rate != null ? percentTone(rate) : "bg-soft"}
        label={t("topicsPage.progress", { name: topic.name })}
        className="mt-auto"
      />
    </>
  );

  const className = "flex h-full min-w-0 flex-col gap-3 rounded-3xl border border-line bg-white p-4 text-left no-underline sm:p-5";
  return (
    <li className="animate-up list-none" style={style}>
      {empty ? (
        <div className={cn(className, "opacity-60")} aria-disabled="true">
          {body}
        </div>
      ) : (
        <Link
          href={ROUTES.topic(topic.id)}
          className={cn(className, "transition-colors hover:border-navy", focusRing)}
        >
          {body}
        </Link>
      )}
    </li>
  );
};
