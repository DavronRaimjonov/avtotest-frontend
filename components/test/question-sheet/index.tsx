"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { Attempt } from "@/@types";
import { CheckIcon, XIcon } from "@/components/ui/icons";
import { mistakesOf, QuestionNav } from "../test-header";

type Props = {
  attempt: Attempt;
  current: number;
  // Hisoblar o'rniga (jamoaviy testda — "Javob berildi: 5 / 20")
  status?: React.ReactNode;
  blind?: boolean;
  finishing: boolean;
  onGo: (index: number) => void;
  onFinish: () => void;
  onClose: () => void;
};

// Mobil: pastdan chiqadigan savollar ro'yxati, hisoblar va "Yakunlash"
export const QuestionSheet = ({ attempt, current, status, blind, finishing, onGo, onFinish, onClose }: Props) => {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Ota komponent har soniyada (taymer) qayta chiziladi — effekt faqat ochilganda bir marta ishlaydi
  const onEscape = useEffectEvent((e: KeyboardEvent) => e.key === "Escape" && onClose());
  useEffect(() => {
    closeRef.current?.focus();
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in items-end bg-navy/55 lg:hidden" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full animate-sheet-up flex-col gap-4 overflow-y-auto rounded-t-3xl bg-white px-4 pt-5 pb-[calc(16px+env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="sheet-title" className="m-0 text-base font-extrabold">
            {t("test.questions")}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex size-10 items-center justify-center rounded-xl bg-bg text-muted"
          >
            <XIcon size={18} />
          </button>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-1 text-[13px] font-semibold text-muted">
          {status ?? <TestCounts attempt={attempt} />}
        </div>
        <QuestionNav
          questions={attempt.questions}
          current={current}
          blind={blind}
          layout="grid"
          onGo={(i) => {
            onGo(i);
            onClose();
          }}
        />
        <button
          type="button"
          onClick={onFinish}
          disabled={finishing}
          className="flex h-12 flex-none items-center justify-center gap-2 rounded-xl bg-navy text-sm font-bold text-white disabled:opacity-60"
        >
          <CheckIcon size={16} />
          {finishing ? t("test.finishing") : t("test.finish")}
        </button>
      </div>
    </div>
  );
};

// "To'g'ri: 6 · Xato: 2 · Qoldi: 12" (imtihonda "Xato: 1 / 2")
export const TestCounts = ({ attempt }: { attempt: Attempt }) => {
  const { t } = useTranslation();
  const left = attempt.questionCount - attempt.answeredCount;
  const correct = attempt.questions.filter((q) => q.isCorrect === true).length;
  const { wrong, max } = mistakesOf(attempt);
  return (
    <>
      <span className="text-ok-text">{t("test.correctCount", { count: correct })}</span>
      <span aria-hidden="true">·</span>
      <span className="text-bad-text">
        {max !== null ? t("testUi.wrongOfMax", { wrong, max }) : t("test.wrongCount", { count: wrong })}
      </span>
      <span aria-hidden="true">·</span>
      <span>{t("testUi.left", { count: left })}</span>
    </>
  );
};
