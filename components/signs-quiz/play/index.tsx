"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SignGroup, SignQuizItem } from "@/@types";
import { type OptionState } from "@/components/test/answer-option";
import { ArrowRightIcon, CheckIcon, ChevronRightIcon, XIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/helpers";
import { isCorrect, signHref, type QuizAnswers } from "../helpers";

type Props = {
  items: SignQuizItem[];
  groups: SignGroup[] | undefined;
  onFinish: (answers: QuizAnswers) => void;
};

type ItemStatus = "correct" | "wrong" | "pending";

const optionBox: Record<OptionState, string> = {
  idle: "border-line bg-white hover:border-pale",
  selected: "border-navy bg-tint-blue",
  correct: "border-2 border-ok bg-ok-bg animate-pop",
  wrong: "border-2 border-bad bg-bad-bg animate-shake",
};

const keyText: Record<OptionState, string> = {
  idle: "text-muted",
  selected: "text-navy",
  correct: "text-ok-text",
  wrong: "text-bad-text",
};

const dotBox: Record<ItemStatus, string> = {
  correct: "bg-ok text-white",
  wrong: "bg-bad text-white",
  pending: "bg-bg text-slate",
};

// Dizayn 39: "7 / 20", To'g'ri/Xato hisoblagichlari, savollar xaritasi, chapda belgi (yoki nomi), o'ngda 4 variant.
// Javob frontendda correctId bilan tekshiriladi, keyin belgi kartasi va "Keyingi". Klaviatura: 1–4 — javob, Enter / → — keyingi
export const QuizPlay = ({ items, groups, onFinish }: Props) => {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const item = items[index];
  const chosen = answers[item.index];
  const answered = chosen !== undefined;
  const isLast = index === items.length - 1;

  const statusOf = (it: SignQuizItem): ItemStatus =>
    answers[it.index] === undefined ? "pending" : isCorrect(it, answers) ? "correct" : "wrong";
  const correctCount = items.filter((it) => statusOf(it) === "correct").length;
  const wrongCount = items.filter((it) => statusOf(it) === "wrong").length;

  const choose = (id: number) => {
    if (!answered) setAnswers((a) => ({ ...a, [item.index]: id }));
  };
  const next = () => {
    if (!answered) return;
    if (isLast) onFinish(answers);
    else setIndex((i) => i + 1);
  };

  // Yangi savol — fokus savol sarlavhasiga (ekran o'quvchi uchun), javobdan keyin — "Keyingi" tugmasiga
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [index]);
  useEffect(() => {
    if (!answered) return;
    nextRef.current?.focus({ preventScroll: true });
    nextRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [answered]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, a, [contenteditable='true'], [role='listbox']")) return;
      const n = Number(e.key);
      if (!answered && Number.isInteger(n) && n >= 1 && n <= item.options.length) {
        e.preventDefault();
        setAnswers((a) => ({ ...a, [item.index]: item.options[n - 1].id }));
      } else if (answered && (e.key === "Enter" || e.key === "ArrowRight")) {
        // Fokus "Keyingi" tugmasida bo'lsa Enter uni o'zi bosadi
        if (e.key === "Enter" && target === nextRef.current) return;
        e.preventDefault();
        if (isLast) onFinish(answers);
        else setIndex((i) => i + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered, answers, isLast, item, onFinish]);

  const stateOf = (id: number): OptionState => {
    if (!answered) return "idle";
    if (id === item.correctId) return "correct";
    return id === chosen ? "wrong" : "idle";
  };

  const correct = chosen === item.correctId;
  const href = signHref(item.answer.groupId, item.answer.slug, groups);

  return (
    <section
      aria-labelledby="signs-quiz-question"
      className="flex min-w-0 flex-col gap-4 rounded-3xl border border-line bg-white p-4 lg:gap-5 lg:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <b className="text-lg font-extrabold text-ink tabular-nums lg:text-xl">
          <span className="sr-only">{t("signsQuiz.progress", { current: index + 1, total: items.length })}</span>
          <span aria-hidden="true">{t("signsQuiz.position", { current: index + 1, total: items.length })}</span>
        </b>
        <div className="flex gap-2">
          <span className="rounded-full bg-ok-bg px-2.5 py-1 text-xs font-extrabold text-ok-text tabular-nums">
            {t("signsQuiz.correctCount", { n: correctCount })}
          </span>
          <span className="rounded-full bg-bad-bg px-2.5 py-1 text-xs font-extrabold text-bad-text tabular-nums">
            {t("signsQuiz.wrongCount", { n: wrongCount })}
          </span>
        </div>
      </div>

      {/* Savollar xaritasi: yashil — to'g'ri, qizil — xato, kulrang — hali javob berilmagan */}
      <ol aria-label={t("signsQuiz.map")} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {items.map((it, i) => {
          const status = statusOf(it);
          return (
            <li
              key={it.index}
              aria-current={i === index ? "step" : undefined}
              aria-label={t(`signsQuiz.itemStatus.${status}`, { n: i + 1 })}
              className={cn(
                "flex size-7 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums sm:size-8",
                dotBox[status],
                i === index && "ring-2 ring-navy ring-offset-2",
              )}
            >
              <span aria-hidden="true">{i + 1}</span>
            </li>
          );
        })}
      </ol>

      <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
        {item.type === "image" ? (
          <span className="flex h-44 items-center justify-center rounded-3xl bg-bg sm:aspect-square sm:h-auto sm:self-start">
            {item.prompt.imageUrl && (
              <span className="relative size-32 sm:size-4/5">
                <Image src={item.prompt.imageUrl} alt={t("signsQuiz.promptAlt")} fill unoptimized priority sizes="(min-width: 640px) 320px, 128px" className="object-contain" />
              </span>
            )}
          </span>
        ) : (
          <p className="m-0 flex min-h-28 items-center justify-center rounded-3xl bg-bg px-4 py-5 text-center text-base leading-snug font-extrabold break-words text-ink sm:aspect-square sm:min-h-0 sm:self-start lg:text-lg">
            {item.prompt.name}
          </p>
        )}

        <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
          <h2
            id="signs-quiz-question"
            ref={headingRef}
            tabIndex={-1}
            className="m-0 scroll-mt-24 text-lg leading-snug font-extrabold text-ink outline-none lg:text-xl"
          >
            {item.type === "image" ? t("signsQuiz.questionImage") : t("signsQuiz.questionName")}
          </h2>

          {item.type === "image" ? (
            <div role="group" aria-label={t("signsQuiz.options")} className="flex flex-col gap-2.5">
              {item.options.map((o, i) => {
                const state = stateOf(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(o.id)}
                    className={cn(
                      "flex min-h-13 w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border px-3.5 py-2.5 text-left transition-[border-color,background] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-default lg:min-h-15 lg:px-4",
                      optionBox[state],
                    )}
                  >
                    <span className={cn("w-6 flex-none text-[13px] font-extrabold tabular-nums", keyText[state])}>F{i + 1}</span>
                    <span className="min-w-0 flex-1 basis-32 text-sm leading-snug font-bold break-words text-ink lg:text-[15px]">{o.name}</span>
                    <OptionBadge state={state} />
                  </button>
                );
              })}
            </div>
          ) : (
            <div role="group" aria-label={t("signsQuiz.options")} className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {item.options.map((o, i) => {
                const state = stateOf(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(o.id)}
                    aria-label={t("signsQuiz.option", { n: i + 1 })}
                    className={cn(
                      "relative flex aspect-4/3 items-center justify-center rounded-2xl border p-4 transition-[border-color,background] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-default",
                      optionBox[state],
                    )}
                  >
                    <span className={cn("absolute top-2 left-3 text-[13px] font-extrabold", keyText[state])} aria-hidden="true">
                      F{i + 1}
                    </span>
                    {state === "correct" && (
                      <CheckIcon size={20} className="absolute top-2 right-2 text-ok-text" aria-label={t("signsQuiz.correctBadge")} />
                    )}
                    {state === "wrong" && (
                      <XIcon size={20} className="absolute top-2 right-2 text-bad-text" aria-label={t("signsQuiz.yourAnswer")} />
                    )}
                    {o.imageUrl && (
                      <span className="relative size-3/4">
                        <Image src={o.imageUrl} alt="" fill unoptimized sizes="160px" className="object-contain" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Javobdan keyin: belgi raqami, nomi va tavsifi */}
      <div aria-live="polite">
        {answered && (
          <div className="flex animate-fade-in flex-col gap-1 rounded-2xl bg-bg p-4">
            <span className="sr-only">{correct ? t("signsQuiz.correct") : t("signsQuiz.wrong")}</span>
            <b className="text-sm leading-snug break-words text-ink lg:text-base">
              <span className="tabular-nums">{item.answer.code}</span> · {item.answer.name}
            </b>
            {item.answer.description && (
              <p className="m-0 text-sm leading-relaxed text-slate">{item.answer.description}</p>
            )}
            {href && (
              <Link
                href={href}
                className="mt-1 flex items-center gap-1 self-start text-sm font-bold text-navy-2 no-underline hover:underline"
              >
                {t("signsQuiz.openSign")}
                <ChevronRightIcon size={16} />
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 text-xs text-muted max-sm:hidden">{t("signsQuiz.keysHint")}</p>
        <button
          ref={nextRef}
          type="button"
          onClick={next}
          disabled={!answered}
          className="btn-hover flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 text-sm font-extrabold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:opacity-40 sm:ml-auto sm:w-auto"
        >
          {isLast ? t("signsQuiz.finish") : t("signsQuiz.next")}
          <ArrowRightIcon size={16} />
        </button>
      </div>
    </section>
  );
};

const OptionBadge = ({ state }: { state: OptionState }) => {
  const { t } = useTranslation();
  if (state === "correct")
    return (
      <span className="ml-auto flex flex-none animate-fade-in items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-extrabold text-ok-text">
        <CheckIcon size={14} />
        {t("signsQuiz.correctBadge")}
      </span>
    );
  if (state === "wrong")
    return (
      <span className="ml-auto flex flex-none animate-fade-in items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-extrabold text-bad-text">
        <XIcon size={14} />
        {t("signsQuiz.yourAnswer")}
      </span>
    );
  return null;
};
