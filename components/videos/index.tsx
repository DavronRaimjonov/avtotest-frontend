"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { ChevronRightIcon, CrownIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { usePaywallStore } from "@/store/paywall.store";
import { useVideoLessons, type VideoLessonState } from "./use-videos";

// /videos — chapda darslar (raqam, mavzular, progress, yopiqlarida "Max bilan ochish"),
// o'ngda tanlangan darsning mavzulari. Mobilda mavzular tanlangan dars ostida ochiladi
export const VideoLessons = () => {
  const { t } = useTranslation();
  const initial = Number(useSearchParams().get("lesson")) || 1;
  const [selected, setSelected] = useState(initial);
  const { lessons, canWatch, isPending, isError, refetch } = useVideoLessons();
  const current = lessons.find((l) => l.number === selected) ?? lessons[0];
  const topicCount = lessons.reduce((n, l) => n + l.items.length, 0);

  return (
    <PageContainer>
      <PageHeader
        title={t("videosPage.title")}
        subtitle={
          lessons.length
            ? `${t("videosPage.subtitle")} · ${t("videosPage.lessonsCount", { count: lessons.length, topics: topicCount })}`
            : t("videosPage.subtitle")
        }
      />

      {!canWatch && !isPending && !isError && <MaxBanner />}

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isPending ? (
        <div className="flex flex-col gap-6 lg:flex-row">
          <Skeleton className="h-130 lg:w-105" />
          <Skeleton className="h-100 flex-1" />
        </div>
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <ul className="m-0 flex list-none flex-col overflow-hidden rounded-3xl border border-line bg-white p-0 lg:w-105 lg:flex-none">
            {lessons.map((lesson) => {
              const active = lesson.number === current?.number;
              return (
                <li key={lesson.number} className="border-t border-line first:border-t-0">
                  <LessonRow lesson={lesson} active={active} onSelect={() => setSelected(lesson.number)} />
                  {/* Mobil: mavzular shu dars ostida */}
                  {active && (
                    <div className="border-t border-line bg-bg p-3 lg:hidden">
                      <TopicList lesson={lesson} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {current && (
            <section className="hidden min-w-0 flex-1 flex-col gap-3 lg:flex">
              <div className="flex flex-col gap-0.5">
                <h2 className="m-0 text-xl font-extrabold">{t("lessons.lesson", { n: current.number })}</h2>
                <span className="text-sm text-muted">
                  {t("lessons.progress", { count: current.items.length, done: current.done })}
                </span>
              </div>
              <TopicList lesson={current} />
            </section>
          )}
        </div>
      )}
    </PageContainer>
  );
};

// Tarifda "videos" yo'q: Max haqida qisqa xabar va paywall
const MaxBanner = () => {
  const { t } = useTranslation();
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white px-5 py-4">
      <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-tint-yellow text-tint-yellow-fg">
        <CrownIcon size={20} />
      </span>
      <span className="min-w-0 flex-1 text-[15px] font-semibold text-slate">{t("videosPage.maxSoon")}</span>
      <button
        type="button"
        onClick={() => openPaywall("videos")}
        className="btn-hover flex h-11 items-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white"
      >
        <CrownIcon size={16} />
        {t("videosPage.unlockMax")}
      </button>
    </div>
  );
};

// Dars qatori. Yopiq darsda ostida "Max bilan ochish →" (tugma ichida tugma bo'lmasligi uchun alohida)
const LessonRow = ({ lesson, active, onSelect }: { lesson: VideoLessonState; active: boolean; onSelect: () => void }) => {
  const { t } = useTranslation();
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  const pct = lesson.items.length ? Math.round((lesson.done / lesson.items.length) * 100) : 0;

  return (
    <div className={cn("flex flex-col transition-colors", active ? "bg-tint-blue" : "hover:bg-bg")}>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        className={cn("flex w-full items-start gap-3.5 px-5 pt-4 text-left", lesson.locked ? "pb-1.5" : "pb-4")}
      >
        <span
          className={cn(
            "flex size-11 flex-none items-center justify-center rounded-2xl text-base font-extrabold",
            active ? "bg-navy text-white" : "bg-bg text-slate",
          )}
        >
          {lesson.number}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center justify-between gap-3">
            <b className={cn("flex items-center gap-1.5 text-base", lesson.locked && !active && "text-slate")}>
              {t("lessons.lesson", { n: lesson.number })}
              {lesson.locked && <LockIcon size={14} className="text-subtle" />}
            </b>
            <span className="flex-none text-[13px] font-semibold text-muted">
              {lesson.done} / {lesson.items.length}
            </span>
          </span>
          <span className="truncate text-[13px] text-muted">{lesson.topics.map((x) => x.name).join(", ")}</span>
          <span className="mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
            <span className="block h-full rounded-full bg-ok" style={{ width: `${pct}%` }} />
          </span>
        </span>
      </button>
      {lesson.locked && (
        <button
          type="button"
          onClick={() => openPaywall("videos")}
          className="ml-20 flex w-fit items-center gap-1.5 pb-4 text-[13px] font-bold text-navy-2 hover:underline"
        >
          <CrownIcon size={14} />
          {t("videosPage.unlockMax")}
        </button>
      )}
    </div>
  );
};

// Darsning mavzulari: ochig'i — video sahifasiga, yopig'i — paywall oynasi
const TopicList = ({ lesson }: { lesson: VideoLessonState }) => {
  const { t } = useTranslation();
  const openPaywall = usePaywallStore((s) => s.openPaywall);

  return (
    <ul className="m-0 flex list-none flex-col overflow-hidden rounded-3xl border border-line bg-white p-0">
      {lesson.items.map(({ topic, open, free, done }) => {
        const content = (
          <>
            <span
              className={cn(
                "flex size-10 flex-none items-center justify-center rounded-full",
                open ? "bg-navy text-white" : "bg-soft text-subtle",
              )}
            >
              {open ? <PlayIcon size={14} /> : <LockIcon size={16} />}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <b className={cn("text-[15px] leading-snug", open ? "text-ink" : "font-semibold text-slate")}>{topic.name}</b>
              <span className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className={open && done ? "font-semibold text-ok-text" : "text-muted"}>
                  {!open ? t("lessons.locked") : done ? t("lessons.done") : t("lessons.questions", { count: topic.questionCount })}
                </span>
                {free && (
                  <span className="rounded-full bg-ok-bg px-2 py-0.5 text-xs font-extrabold text-ok-text">
                    {t("videosPage.free")}
                  </span>
                )}
              </span>
            </span>
            <ChevronRightIcon size={16} className={open ? "text-muted" : "text-pale"} />
          </>
        );
        const className = "flex w-full items-center gap-3.5 px-5 py-4 text-left text-ink no-underline hover:bg-bg";
        return (
          <li key={topic.id} className="border-t border-line first:border-t-0">
            {open ? (
              <Link href={ROUTES.video(topic.slug)} className={className}>
                {content}
              </Link>
            ) : (
              <button type="button" onClick={() => openPaywall("videos")} className={className}>
                {content}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};
