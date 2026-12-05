"use client";

import Image from "next/image";
import { canOptimizeImage } from "@/lib/image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { BookmarkItem } from "@/@types";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { ListFooter, LoginRequired, primaryBtn, useQuestionList } from "@/components/question-list";
import { QuestionDetails } from "@/components/question-list/question-details";
import { PlayIcon, WarningIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { EmptyState, QueryError, Skeleton, stateBtn } from "@/components/ui/states";
import { useBookmarksQuery } from "@/hooks/useQuery";
import { MAX_TEST_COUNT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useRemoveBookmarkMutation, useStartAttempt } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { StarIcon } from "./star-icon";

// /saved — test paytida yulduzcha bilan saqlangan savollar (GET /me/bookmarks): 2 ustunli kartalar
// (rasm, mavzu, savol, to'g'ri javob, yulduzcha — olib tashlash) va "Hammasini yechish (N)" (source: "bookmarks")
export const Saved = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const query = useBookmarksQuery();
  const remove = useRemoveBookmarkMutation();
  const { start, isPending: starting } = useStartAttempt();
  const { items, total, sentinel } = useQuestionList(query);
  const ready = hasSession && !query.isPending && !query.isError && items.length > 0;

  return (
    <PageContainer>
      <PageHeader title={t("savedPage.title")} subtitle={t("savedPage.subtitle")} />

      {ready && (
        <button
          type="button"
          disabled={starting}
          onClick={() => start({ source: "bookmarks", mode: "practice", count: Math.min(total, MAX_TEST_COUNT) })}
          className={cn(primaryBtn, "h-12 px-6 sm:self-end")}
        >
          <PlayIcon size={14} />
          {starting ? t("common.starting") : t("savedPage.solveAll", { count: total })}
        </button>
      )}

      {!hasSession ? (
        <LoginRequired />
      ) : query.isError ? (
        <QueryError error={query.error} onRetry={() => query.refetch()} />
      ) : query.isPending ? (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-3xl lg:h-40" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon="⭐"
          title={t("saved.emptyTitle")}
          text={t("saved.emptyText")}
          action={
            <Link href={ROUTES.tests} className={stateBtn}>
              <PlayIcon size={16} />
              {t("mistakesPage.startTest")}
            </Link>
          }
        />
      ) : (
        <>
          <ul className="m-0 grid list-none gap-4 p-0 lg:grid-cols-2 lg:gap-6">
            {items.map((item) => (
              <SavedCard key={item.id} item={item} onRemove={() => remove.mutate(item.id)} />
            ))}
          </ul>
          <ListFooter query={query} sentinel={sentinel} />
        </>
      )}
    </PageContainer>
  );
};

const SavedCard = ({ item, onRemove }: { item: BookmarkItem; onRemove: () => void }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panelId = `saved-${item.id}`;
  const correct = item.answers.find((a) => a.id === item.correctAnswerId);

  return (
    <li className={cn("min-w-0 rounded-3xl border bg-white p-4 sm:p-5", open ? "border-navy/40 lg:col-span-2" : "border-line")}>
      <div className="flex gap-3 sm:gap-4 lg:gap-5">
        <span className="relative flex size-16 flex-none items-center justify-center overflow-hidden rounded-2xl bg-img sm:h-24 sm:w-32 lg:h-28 lg:w-36">
          {item.imageUrl ? (
            <Image src={item.imageUrl} alt="" fill unoptimized={!canOptimizeImage(item.imageUrl)} sizes="(min-width: 1024px) 144px, (min-width: 640px) 128px, 64px" className="object-cover" />
          ) : (
            <WarningIcon size={26} className="text-subtle" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start gap-3">
            {item.topic ? (
              <span className="min-w-0 flex-1 truncate rounded-full bg-bg px-3 py-1 text-xs font-bold text-slate">
                {item.topic.name}
              </span>
            ) : (
              <span className="flex-1" />
            )}
            <button
              type="button"
              onClick={onRemove}
              aria-label={t("savedPage.unsave")}
              title={t("savedPage.unsave")}
              className="-m-2 flex size-10 flex-none items-center justify-center rounded-xl text-accent hover:bg-tint-yellow"
            >
              <StarIcon size={22} />
            </button>
          </div>
          <p className={cn("m-0 text-sm leading-snug font-bold break-words text-ink lg:text-[15px]", !open && "line-clamp-3")}>{item.text}</p>
          {correct && (
            <p className="m-0 text-xs leading-snug font-semibold break-words text-ok-text lg:text-[13px]">
              {t("questions.correctAnswer")}: {correct.text}
            </p>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="mt-auto -mb-2 self-start py-2 text-xs font-bold text-navy-2 hover:underline"
          >
            {open ? t("mistakesPage.hide") : t("mistakesPage.show")}
          </button>
        </div>
      </div>
      {open && <QuestionDetails id={panelId} item={item} />}
    </li>
  );
};
