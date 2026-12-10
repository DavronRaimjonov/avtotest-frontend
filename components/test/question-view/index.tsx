"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AttemptQuestion, ExamMode } from "@/@types";
import { BookmarkIcon, FlagIcon, InfoIcon, SearchIcon, WarningIcon } from "@/components/ui/icons";
import { ImageZoom } from "@/components/ui/image-zoom";
import { useImageZoom } from "@/hooks/useImageZoom";
import { cn } from "@/lib/helpers";
import { AnswerOption, type OptionState } from "../answer-option";
import { QuestionImage } from "../question-image";

type Props = {
  question: AttemptQuestion;
  index: number;
  total: number;
  mode: ExamMode;
  // Imtihondagi xatolar (max — ruxsat etilgani, mashqda null)
  wrong: number;
  max: number | null;
  // Jamoaviy test: to'g'ri/xato va ogohlantirish ko'rsatilmaydi
  blind?: boolean;
  saved: boolean;
  onPick: (answerId: number) => void;
  onBookmark: () => void;
  onReport: () => void;
};

// isCorrect === null — javob serverdan kutilmoqda: faqat tanlangan belgilanadi
const optionState = (answerId: number, q: AttemptQuestion): OptionState => {
  if (q.myAnswerId === null) return "idle";
  if (q.isCorrect === null) return q.myAnswerId === answerId ? "selected" : "idle";
  if (answerId === q.correctAnswerId) return "correct";
  if (answerId === q.myAnswerId) return "wrong";
  return "idle";
};

const pill =
  "flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold text-ink transition-colors hover:border-navy/30";

// Savol ekrani. Izoh test davomida ko'rsatilmaydi — faqat natija va javoblar tahlilida (DIZAYN-app-logika §6.3)
export const QuestionView = ({ question, index, total, mode, wrong, max, blind, saved, onPick, onBookmark, onReport }: Props) => {
  const { t } = useTranslation();
  const [zoomed, setZoomed] = useState(false);
  const canZoom = useImageZoom();
  // Ikkala rejimda bir marta javob beriladi: natija darhol ko'rinadi, o'zgartirib bo'lmaydi
  const locked = question.myAnswerId !== null;

  return (
    <div className="mx-auto grid w-full max-w-350 min-w-0 flex-1 content-start gap-4 px-4 pt-4 pb-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-4 lg:px-6 lg:pt-8 xl:px-10">
      <div className={cn("lg:col-start-2 lg:row-start-1", !question.imageUrl && "max-lg:hidden")}>
        <QuestionImage
          src={question.imageUrl}
          alt={question.text}
          noImage={t("test.noImage")}
          zoomLabel={t("testUi.zoom")}
          onZoom={canZoom ? () => setZoomed(true) : undefined}
        />
      </div>

      <section className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:gap-3.5">
        <span className="text-sm font-semibold text-muted max-lg:hidden">
          {t("test.question", { n: index + 1, total })}
          {question.topic && ` · ${question.topic.name}`}
        </span>
        <h1 className="m-0 mb-1 text-lg leading-snug font-extrabold tracking-tight break-words text-ink lg:mb-2 lg:text-2xl">
          {question.text}
        </h1>
        <div className="flex flex-col gap-3" role="group" aria-label={t("testUi.answers")}>
          {question.answers.map((a) => (
            <AnswerOption
              key={a.id}
              optionKey={`F${a.position}`}
              text={a.text}
              state={optionState(a.id, question)}
              disabled={locked}
              onClick={() => onPick(a.id)}
            />
          ))}
        </div>
        {!blind && <ModeNotice mode={mode} wrong={wrong} max={max} />}
      </section>

      <aside className="flex flex-wrap gap-2 max-lg:hidden lg:col-start-2 lg:row-start-2">
        <button
          type="button"
          aria-pressed={saved}
          onClick={onBookmark}
          className={cn(pill, saved && "border-navy bg-navy text-white hover:border-navy")}
        >
          <BookmarkIcon size={16} fill={saved ? "currentColor" : "none"} />
          {saved ? t("test.saved") : t("test.save")}
        </button>
        <button type="button" aria-haspopup="dialog" onClick={onReport} className={pill}>
          <FlagIcon size={16} />
          {t("test.report")}
        </button>
        {canZoom && question.imageUrl && (
          <button type="button" onClick={() => setZoomed(true)} aria-haspopup="dialog" className={pill}>
            <SearchIcon size={16} />
            {t("testUi.zoom")}
          </button>
        )}
      </aside>

      {canZoom && question.imageUrl && (
        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-haspopup="dialog"
          className="-mt-2 flex min-h-10 items-center gap-1.5 self-start text-[13px] font-bold text-navy-2 lg:hidden"
        >
          <SearchIcon size={15} />
          {t("testUi.zoom")}
        </button>
      )}

      {zoomed && question.imageUrl && (
        <ImageZoom src={question.imageUrl} alt={question.text} onClose={() => setZoomed(false)} />
      )}
    </div>
  );
};

// Mashq: izoh qachon chiqishi va klaviatura. Imtihon: qoidalar, oxirgi ruxsat etilgan xatoda — qizil ogohlantirish
const ModeNotice = ({ mode, wrong, max }: { mode: ExamMode; wrong: number; max: number | null }) => {
  const { t } = useTranslation();

  if (mode === "practice" || max === null) {
    return (
      <p className="m-0 mt-1 flex items-start gap-2 text-[13px] leading-relaxed text-muted">
        <InfoIcon size={16} className="mt-0.5 flex-none" />
        <span>
          {t("testUi.explanationLater")}
          <span className="max-lg:hidden"> · {t("testUi.keysHint")}</span>
        </span>
      </p>
    );
  }

  const danger = wrong >= max;
  return (
    <p
      role="status"
      className={cn(
        "m-0 mt-1 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm leading-relaxed font-bold",
        danger ? "bg-bad-bg text-bad-text" : "bg-tint-yellow text-tint-yellow-fg",
      )}
    >
      <WarningIcon size={16} className="mt-0.5 flex-none" />
      {wrong > max
        ? t("test.failedLimit", { count: wrong })
        : danger
          ? t("testUi.lastMistake", { n: wrong })
          : t("testUi.examRules", { max, next: max + 1 })}
    </p>
  );
};
