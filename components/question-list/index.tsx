"use client";

import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { Paginated, SavedQuestion } from "@/@types";
import { ChevronDownIcon, LoginIcon } from "@/components/ui/icons";
import { StateCard, stateBtn, stateBtnLight } from "@/components/ui/states";
import { cn } from "@/lib/helpers";
import { useAuthStore } from "@/store/auth.store";

// "Saqlanganlar" (/saved) va "Xatolarim" (/mistakes) uchun umumiy qismlar: sahifalangan ro'yxat,
// kirish taklifi va ro'yxat oxiri ("Yana yuklash")

export type ListQuery<T extends SavedQuestion> = UseInfiniteQueryResult<InfiniteData<Paginated<T>>>;

// Yuklangan elementlar, umumiy soni va oxiriga yetganda keyingi sahifa (tugma — zaxira)
export const useQuestionList = <T extends SavedQuestion>(query: ListQuery<T>) => {
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const items = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  // Eng oxirgi sahifadagi total — olib tashlashdan keyin ham to'g'ri
  const total = data?.pages.at(-1)?.total ?? 0;

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && !isFetchingNextPage && fetchNextPage(),
      { rootMargin: "400px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return { items, total, sentinel };
};

export const primaryBtn =
  "btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white no-underline disabled:cursor-not-allowed disabled:opacity-60";

// Mehmon (kirmagan): bu bo'limlar faqat kirganlarga
export const LoginRequired = () => {
  const { t } = useTranslation();
  const openLogin = useAuthStore((s) => s.openLogin);
  return (
    <StateCard
      icon="🔐"
      title={t("questions.loginTitle")}
      text={t("questions.loginText")}
      action={
        <button type="button" onClick={() => openLogin()} className={stateBtn}>
          <LoginIcon size={18} />
          {t("common.login")}
        </button>
      }
    />
  );
};

// Savol matni yonidagi javob "pill"lari: qizil — foydalanuvchi javobi, yashil — to'g'ri javob
export const AnswerPill = ({ tone, label, text }: { tone: "bad" | "ok"; label: string; text: string }) => (
  <span
    className={cn(
      "inline-block max-w-full rounded-lg px-2.5 py-1 text-xs leading-snug font-bold break-words lg:text-[13px]",
      tone === "bad" ? "bg-bad-bg text-bad-text" : "bg-ok-bg text-ok-text",
    )}
  >
    {label}: {text}
  </span>
);

// Ro'yxat oxiri: kuzatuvchi nuqta va "Yana yuklash"
export const ListFooter = <T extends SavedQuestion>({
  query,
  sentinel,
}: {
  query: ListQuery<T>;
  sentinel: React.RefObject<HTMLDivElement | null>;
}) => {
  const { t } = useTranslation();
  return (
    <>
      <div ref={sentinel} aria-hidden="true" />
      {query.hasNextPage && (
        <button
          type="button"
          onClick={() => query.fetchNextPage()}
          disabled={query.isFetchingNextPage}
          className={cn(stateBtnLight, "self-center")}
        >
          <ChevronDownIcon size={18} />
          {query.isFetchingNextPage ? t("questions.loading") : t("questions.loadMore")}
        </button>
      )}
    </>
  );
};
