"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { PageContainer } from "@/components/layout/page-header";
import { PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { EmptyState, PlannedBadge, QueryError, Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/helpers";
import type { Chapter } from "@/lib/lessons";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { useChapters } from "./use-lessons";

// Bob testi — dizayndagi "Shu mavzu bo'yicha 10 ta savol yeching"
const CHAPTER_TEST_SIZE = 10;

// /lessons va /lessons/<mavzu> — YHQ darslik (🕓 rejada). Chapda boblar ro'yxati, o'ngda tanlangan bob:
// rasmiy matn hali yo'q (o'rnida "Rejada" holati, matn soxtalashtirilmaydi) va "Mavzu testi" (source: "topic", 10 ta).
// Mobilda boblar tepada gorizontal ro'yxat
export const Lessons = () => {
  const { t } = useTranslation();
  const { topic: slug } = useParams<{ topic?: string }>();
  const lessonParam = Number(useSearchParams().get("lesson")) || 0;
  const { chapters, isPending, isError, error, refetch } = useChapters();
  const current =
    chapters.find((c) => c.topic.slug === slug) ?? chapters.find((c) => c.number === lessonParam) ?? chapters[0];

  const title = (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-base font-extrabold text-ink sm:text-lg">{t("lessonsPage.title")}</span>
      <PlannedBadge />
    </span>
  );

  if (isError) {
    return (
      <PageContainer>
        {title}
        <QueryError error={error} onRetry={() => refetch()} />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="lg:flex-row lg:items-start">
      {/* Kompyuter: chapda boblar kartasi */}
      <aside
        aria-label={t("lessonsPage.chapters")}
        className="flex flex-col gap-3 rounded-3xl border border-line bg-white p-5 max-lg:hidden lg:sticky lg:top-10 lg:min-h-[calc(100dvh-5rem)] lg:w-64 lg:flex-none xl:w-75"
      >
        <h2 className="m-0 px-2">{title}</h2>
        {isPending ? (
          <div className="flex flex-col gap-3 px-2">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="h-6" />
            ))}
          </div>
        ) : (
          <ChapterList chapters={chapters} current={current} />
        )}
      </aside>

      {/* Mobil: sarlavha va gorizontal boblar */}
      <div className="flex flex-col gap-3 lg:hidden">
        {title}
        {isPending ? <Skeleton className="h-11" /> : <ChapterChips chapters={chapters} current={current} />}
      </div>

      <section className="flex min-w-0 flex-1 flex-col gap-5">
        {isPending ? (
          <>
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-40 rounded-3xl" />
            <Skeleton className="h-28 rounded-3xl" />
          </>
        ) : !current ? (
          <EmptyState icon="📖" title={t("lessonsPage.emptyTitle")} />
        ) : (
          <>
            <h1 className="m-0 text-xl leading-tight font-extrabold tracking-tight wrap-break-word lg:text-2xl">{current.topic.name}</h1>
            <div className="flex flex-col items-start gap-3 rounded-3xl border border-line bg-white p-4 sm:p-6">
              <p className="m-0 text-sm leading-relaxed text-slate lg:text-[15px]">{t("lessonsPage.soonText")}</p>
            </div>
            <ChapterTest chapter={current} />
          </>
        )}
      </section>
    </PageContainer>
  );
};

const ChapterList = ({ chapters, current }: { chapters: Chapter[]; current?: Chapter }) => (
  <ol className="m-0 flex list-none flex-col gap-1 p-0">
    {chapters.map((c) => {
      const active = c.topic.id === current?.topic.id;
      return (
        <li key={c.topic.id}>
          <Link
            href={ROUTES.lesson(c.topic.slug)}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={cn(
              "block rounded-xl px-3 py-2.5 text-sm leading-snug font-bold no-underline transition-colors",
              active ? "bg-tint-yellow text-tint-yellow-fg" : "text-slate hover:bg-bg hover:text-ink",
            )}
          >
            {c.number}. {c.topic.name}
          </Link>
        </li>
      );
    })}
  </ol>
);

const ChapterChips = ({ chapters, current }: { chapters: Chapter[]; current?: Chapter }) => {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("lessonsPage.chapters")} className="-mx-4 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
      <ol className="m-0 flex list-none gap-2 p-0">
        {chapters.map((c) => {
          const active = c.topic.id === current?.topic.id;
          return (
            <li key={c.topic.id} className="flex-none">
              <Link
                href={ROUTES.lesson(c.topic.slug)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center rounded-2xl border px-3.5 text-[13px] font-bold whitespace-nowrap no-underline",
                  active ? "border-accent bg-tint-yellow text-tint-yellow-fg" : "border-line bg-white text-slate",
                )}
              >
                {c.number}. {c.topic.name}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

// "Shu mavzu bo'yicha 10 ta savol yeching" + "Mavzu testi". Mehmonga — kirish taklifi (useStartAttempt o'zi)
const ChapterTest = ({ chapter }: { chapter: Chapter }) => {
  const { t } = useTranslation();
  const { start, isPending } = useStartAttempt();
  const count = Math.min(CHAPTER_TEST_SIZE, chapter.topic.questionCount);
  if (count === 0) return null;

  return (
    <div className="flex min-w-0 flex-col gap-3.5 rounded-3xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
      <p className="m-0 text-sm leading-snug font-bold text-ink lg:text-[15px]">{t("lessonsPage.testText", { count })}</p>
      <button
        type="button"
        disabled={isPending}
        onClick={() => start({ source: "topic", topicId: chapter.topic.id, mode: "practice", count })}
        className="btn-hover flex h-11 flex-none items-center justify-center gap-2 rounded-2xl bg-navy px-5 text-sm font-extrabold text-white disabled:opacity-60"
      >
        <PlayIcon size={16} />
        {isPending ? t("common.starting") : t("lessonsPage.testButton")}
      </button>
    </div>
  );
};
