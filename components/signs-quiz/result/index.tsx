"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { SignGroup, SignQuizItem } from "@/@types";
import { ChevronRightIcon, GridIcon, RetryIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/helpers";
import { isCorrect, signHref, type QuizAnswers } from "../helpers";

type Props = {
  items: SignQuizItem[];
  answers: QuizAnswers;
  groups: SignGroup[] | undefined;
  onRetry: () => void;
  onOtherCategory: () => void;
};

type Grade = "excellent" | "good" | "fair" | "low";

const gradeOf = (percent: number): Grade =>
  percent >= 90 ? "excellent" : percent >= 70 ? "good" : percent >= 50 ? "fair" : "low";

const gradeBox: Record<Grade, string> = {
  excellent: "bg-ok-bg text-ok-text",
  good: "bg-ok-bg text-ok-text",
  fair: "bg-warn-bg text-warn-text",
  low: "bg-bad-bg text-bad-text",
};

// Dizayn 40: chapda to'q "Natija" kartasi (17 / 20, foiz, "Qaytadan", "Boshqa kategoriya"),
// o'ngda "Xato qilingan belgilar" ro'yxati (belgi sahifasiga havola bilan)
export const QuizResult = ({ items, answers, groups, onRetry, onOtherCategory }: Props) => {
  const { t } = useTranslation();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const total = items.length;
  const correct = items.filter((i) => isCorrect(i, answers)).length;
  const percent = total ? Math.round((correct / total) * 100) : 0;
  const grade = gradeOf(percent);
  const mistakes = items.filter((i) => !isCorrect(i, answers));

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:gap-6">
      <section
        aria-labelledby="signs-quiz-result"
        className="flex min-w-0 flex-col items-center gap-3 rounded-3xl bg-navy px-4 py-6 text-center text-white sm:px-6 lg:py-8"
      >
        <h2
          id="signs-quiz-result"
          ref={headingRef}
          tabIndex={-1}
          className="m-0 text-xs font-extrabold tracking-widest text-white/70 uppercase outline-none"
        >
          {t("signsQuiz.resultLabel")}
        </h2>
        <p className="m-0 flex items-baseline gap-2 font-extrabold tabular-nums">
          <span className="sr-only">{t("signsQuiz.result", { correct, total })}</span>
          <span aria-hidden="true" className="text-2xl leading-none tracking-tight lg:text-[32px]">
            {correct}
          </span>
          <span aria-hidden="true" className="text-lg leading-none text-white/60 lg:text-xl">
            / {total}
          </span>
        </p>
        <span className={cn("rounded-full px-3 py-1 text-xs font-extrabold", gradeBox[grade])}>
          {t("signsQuiz.gradeBadge", { n: percent, grade: t(`signsQuiz.grade.${grade}`) })}
        </span>
        <div className="flex w-full flex-col gap-2.5 pt-1 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
          <button
            type="button"
            onClick={onRetry}
            className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <RetryIcon size={16} />
            {t("signsQuiz.retry")}
          </button>
          <button
            type="button"
            onClick={onOtherCategory}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 px-5 text-sm font-extrabold text-white hover:border-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <GridIcon size={16} />
            {t("signsQuiz.otherCategory")}
          </button>
        </div>
      </section>

      <section
        aria-labelledby="signs-quiz-mistakes"
        className="flex min-w-0 flex-col rounded-3xl border border-line bg-white p-4 lg:p-6"
      >
        <h2 id="signs-quiz-mistakes" className="m-0 pb-3 text-base font-extrabold text-ink lg:text-lg">
          {t("signsQuiz.mistakesTitle")}
        </h2>
        {mistakes.length === 0 ? (
          <p className="m-0 flex items-center gap-3 border-t border-line pt-4 text-sm font-bold text-ok-text">
            <span aria-hidden="true" className="text-xl">
              🎉
            </span>
            {t("signsQuiz.noMistakes")}
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {mistakes.map((item) => (
              <MistakeRow key={item.index} item={item} chosenId={answers[item.index]} groups={groups} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

const Thumb = ({ src, className }: { src?: string | null; className?: string }) => (
  <span className={cn("relative flex flex-none items-center justify-center rounded-2xl bg-bg", className)}>
    {src && (
      <span className="relative size-4/5">
        <Image src={src} alt="" fill unoptimized sizes="96px" className="object-contain" />
      </span>
    )}
  </span>
);

const MistakeRow = ({ item, chosenId, groups }: { item: SignQuizItem; chosenId?: number; groups: SignGroup[] | undefined }) => {
  const { t } = useTranslation();
  const chosen = item.options.find((o) => o.id === chosenId);
  const href = signHref(item.answer.groupId, item.answer.slug, groups);

  return (
    <li className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-3 last:pb-0">
      <Thumb src={item.answer.imageUrl} className="size-12" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <b className="text-sm leading-snug break-words text-ink lg:text-base">
          <span className="tabular-nums">{item.answer.code}</span> · {item.answer.name}
        </b>
        {chosen && (
          <span className="flex min-w-0 flex-wrap items-center gap-2 text-xs leading-snug break-words text-muted lg:text-[13px]">
            {chosen.name ? (
              t("signsQuiz.yourAnswerIs", { answer: chosen.name })
            ) : (
              // "Nom → rasm" savolida tanlangan variant — rasm
              <>
                {t("signsQuiz.yourAnswer")}:
                <Thumb src={chosen.imageUrl} className="size-8 rounded-lg" />
              </>
            )}
          </span>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="flex min-h-10 items-center gap-1 text-sm font-bold text-navy-2 no-underline hover:underline max-sm:ml-15"
        >
          {t("signsQuiz.openSign")}
          <ChevronRightIcon size={16} />
        </Link>
      )}
    </li>
  );
};
