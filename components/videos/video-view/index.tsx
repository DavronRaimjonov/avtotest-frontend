"use client";

import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { PageContainer, TopActions } from "@/components/layout/page-header";
import { TopicMnemonics } from "@/components/topics/topic-mnemonics";
import { ArrowRightIcon, ChevronLeftIcon, CrownIcon, GridIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { Skeleton, StateCard, stateBtn } from "@/components/ui/states";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { usePaywallStore } from "@/store/paywall.store";
import { useVideoLessons } from "../use-videos";

// /videos/<mavzu> — video dars: orqaga paneli, sarlavha, video oynasi va "Testni boshlash"
// (shu mavzu bo'yicha test). Video fayllar hali yo'q — oynada "Videodars tez kunda" ko'rsatiladi
export const VideoView = () => {
  const { t } = useTranslation();
  const { topic: slug } = useParams<{ topic: string }>();
  const { lessons, isPending } = useVideoLessons();
  const { start, isPending: starting } = useStartAttempt();
  const openPaywall = usePaywallStore((s) => s.openPaywall);

  // Barcha mavzular tartib bilan — "keyingi mavzu" uchun
  const flat = lessons.flatMap((l) => l.items.map((item) => ({ ...item, lesson: l.number })));
  const index = flat.findIndex((x) => x.topic.slug === slug);
  const current = flat[index];
  const next = index >= 0 ? flat[index + 1] : undefined;

  if (isPending) {
    return (
      <PageContainer className="max-w-250">
        <Skeleton className="h-14" />
        <Skeleton className="mx-auto h-10 w-2/3" />
        <Skeleton className="aspect-video" />
      </PageContainer>
    );
  }

  if (!current) {
    return (
      <PageContainer className="max-w-250">
        <StateCard
          icon="🎬"
          title={t("lessons.notFound")}
          action={
            <Link href={ROUTES.videos()} className={stateBtn}>
              <GridIcon size={18} />
              {t("videosPage.allLessons")}
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const { topic, open, lesson } = current;

  return (
    <PageContainer className="max-w-250">
      <div className="flex items-center gap-4">
        <Link
          href={ROUTES.videos(lesson)}
          className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl border border-line bg-white px-4 text-sm font-bold text-slate no-underline hover:border-pale"
        >
          <ChevronLeftIcon size={18} className="flex-none text-ink" />
          <span className="truncate">{t("videosPage.allLessons")}</span>
          <span className="ml-auto flex-none text-[13px] font-semibold text-muted">{t("lessons.lesson", { n: lesson })}</span>
        </Link>
        <TopActions className="max-lg:hidden" />
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="m-0 text-[26px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{topic.name}</h1>
        <p className="m-0 text-[15px] text-muted">{t("lessons.watchHint")}</p>
      </div>

      {/* Video oynasi: hozircha joy egallovchi. Yopiq mavzuda — Max taklifi */}
      <div className="rounded-[28px] border border-line bg-white p-2">
        <div className="relative flex aspect-video flex-col items-center justify-center gap-4 overflow-hidden rounded-[22px] bg-[radial-gradient(120%_90%_at_50%_0%,#2f4a8a_0%,#0e1a3a_70%)] px-6 text-center text-white">
          <span className="absolute top-4 left-4 flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-full bg-white/10 text-xs font-extrabold text-accent">
              {lesson}
            </span>
            <span className="flex flex-col">
              <b className="text-sm leading-tight">{topic.name}</b>
              <span className="text-xs text-pale">{t("lessons.lesson", { n: lesson })}</span>
            </span>
          </span>
          {open ? (
            <>
              <span className="flex size-18 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/25 sm:size-20">
                <PlayIcon size={28} />
              </span>
              <span className="flex flex-col items-center gap-1.5">
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-accent uppercase">
                  {t("lessons.soon")}
                </span>
                <span className="max-w-105 text-sm text-pale">{t("lessons.soonText")}</span>
              </span>
            </>
          ) : (
            <>
              <span className="flex size-16 items-center justify-center rounded-2xl bg-white/10 text-accent">
                <LockIcon size={28} />
              </span>
              <span className="flex flex-col items-center gap-1">
                <b className="text-lg">{t("lessons.lockedTitle")}</b>
                <span className="max-w-105 text-sm text-pale">{t("videosPage.maxSoon")}</span>
              </span>
              <button
                type="button"
                onClick={() => openPaywall("videos")}
                className="btn-hover flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-navy"
              >
                <CrownIcon size={16} />
                {t("videosPage.unlockMax")}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={starting || topic.questionCount === 0}
          onClick={() => start({ source: "topic", topicId: topic.id, mode: "practice" })}
          className="btn-hover flex h-14 items-center gap-2.5 rounded-2xl bg-navy px-8 text-base font-extrabold text-white disabled:opacity-60"
        >
          <PlayIcon size={16} />
          {starting ? t("common.starting") : t("lessons.startTest")}
        </button>
        <span className="text-[13px] text-muted">{t("lessons.questions", { count: topic.questionCount })}</span>
      </div>

      {/* "Eslab qolish uchun" kartochkalari (Max) */}
      <TopicMnemonics topic={topic} />

      {next && (
        <Link
          href={next.open ? ROUTES.video(next.topic.slug) : ROUTES.videos(next.lesson)}
          className="flex items-center gap-3 rounded-2xl border border-line bg-white px-5 py-4 text-ink no-underline hover:border-pale"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs font-bold tracking-wide text-muted uppercase">{t("lessons.next")}</span>
            <b className="truncate">{next.topic.name}</b>
          </span>
          {!next.open && <LockIcon size={16} className="text-subtle" />}
          <ArrowRightIcon size={18} className="text-navy-2" />
        </Link>
      )}
    </PageContainer>
  );
};
