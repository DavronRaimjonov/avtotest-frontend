"use client";

import { useTranslation } from "react-i18next";
import type { Attempt } from "@/@types";
import { ArrowRightIcon, CheckIcon, WarningIcon } from "@/components/ui/icons";
import { Modal } from "../modal";
import { mistakesOf } from "../test-header";

type Props = {
  attempt: Attempt;
  finishing: boolean;
  onClose: () => void;
  onConfirm: () => void;
  // Javobsiz savol chipini bosganda shu savolga o'tiladi
  onGo: (index: number) => void;
};

// "Imtihonni hozir yakunlaysizmi?" — faqat foydalanuvchi o'zi oldinroq tugatmoqchi bo'lsa (javobsiz savol qolganda)
export const FinishDialog = ({ attempt, finishing, onClose, onConfirm, onGo }: Props) => {
  const { t } = useTranslation();
  const unanswered = attempt.questions.map((q, i) => ({ q, i })).filter(({ q }) => q.myAnswerId === null);
  const { wrong, max } = mistakesOf(attempt);
  // Javobsizlar xato hisoblanadi: imtihonda limitdan oshsa o'tolmaydi
  const willFail = attempt.mode === "exam" && max !== null && wrong + unanswered.length > max;
  const suffix = t(willFail ? "testUi.finishWillFail" : "testUi.finishCountsWrong");

  return (
    <Modal labelledBy="finish-title" describedBy="finish-text" onClose={onClose}>
      <span className="flex size-12 items-center justify-center rounded-2xl bg-tint-yellow text-navy">
        <WarningIcon size={22} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 id="finish-title" className="m-0 text-lg font-extrabold tracking-tight lg:text-xl">
          {t(attempt.mode === "exam" ? "testUi.finishTitleExam" : "testUi.finishTitle")}
        </h2>
        <p id="finish-text" className="m-0 text-sm leading-relaxed text-muted">
          {t("testUi.confirmText", { total: attempt.questionCount, answered: attempt.answeredCount })}{" "}
          {t("testUi.finishUnansweredPrefix")}{" "}
          <b className="text-ink">{t("testUi.finishUnansweredCount", { count: unanswered.length })}</b>
          {/* Tinish belgisi bilan boshlansa (ru: ".") — bo'sh joysiz */}
          {/^[.,!?]/.test(suffix) ? suffix : ` ${suffix}`}
        </p>
      </div>
      {unanswered.length > 0 && (
        <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
          {unanswered.map(({ q, i }) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                onGo(i);
                onClose();
              }}
              className="h-9 rounded-full bg-bg px-3 text-xs font-bold text-ink hover:bg-soft focus-visible:outline-2 focus-visible:outline-navy"
            >
              {t("result.review.number", { n: q.number })}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-2.5 pt-1 min-[360px]:grid-cols-2">
        <button
          data-autofocus
          type="button"
          onClick={onClose}
          className="flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-bold text-ink hover:border-navy/30"
        >
          <ArrowRightIcon size={16} />
          {t("testUi.confirmContinue")}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={finishing}
          className="flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-navy px-3 text-sm font-bold text-white disabled:opacity-60"
        >
          <CheckIcon size={16} />
          {finishing ? t("test.finishing") : t("testUi.confirmYes")}
        </button>
      </div>
    </Modal>
  );
};
