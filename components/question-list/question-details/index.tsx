"use client";

import Image from "next/image";
import { canOptimizeImage } from "@/lib/image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SavedQuestion } from "@/@types";
import { LockedExplanation } from "@/components/billing/locked-explanation";
import { MnemonicBlock } from "@/components/mnemonic";
import { CheckIcon, XIcon } from "@/components/ui/icons";
import { ImageZoom, ZoomTrigger } from "@/components/ui/image-zoom";
import { useImageZoom } from "@/hooks/useImageZoom";
import { useAccess } from "@/hooks/useAccess";
import { cn } from "@/lib/helpers";

type Props = {
  item: SavedQuestion;
  id: string;
  // "Xatolarim": foydalanuvchi oxirgi marta tanlagan noto'g'ri javob — qizil bilan
  myAnswerId?: number | null;
  // Berilmasa "O'chirish" tugmasi ko'rsatilmaydi (ro'yxat qatorida o'zi bor)
  onRemove?: () => void;
  removeLabel?: string;
};

// Ochilgan savol: javoblar (to'g'ri — yashil, xatolarda tanlangan — qizil), rasm, izoh, mnemonika va "O'chirish"
export const QuestionDetails = ({ item, id, myAnswerId, onRemove, removeLabel }: Props) => {
  const { t } = useTranslation();
  const answers = [...item.answers].sort((a, b) => a.position - b.position);
  // Izohlar faqat tarif bilan: tarifsizga explanation null keladi — o'rnida qulf bloki
  const { has, isLoading } = useAccess();
  const explanationsLocked = !isLoading && !has("explanations");
  const [zoomed, setZoomed] = useState(false);
  const canZoom = useImageZoom();

  return (
    <div id={id} className="flex animate-fade-in flex-col gap-4 pt-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        <ul className="m-0 flex min-w-0 flex-1 list-none flex-col gap-2 p-0">
          {answers.map((a) => {
            const correct = a.id === item.correctAnswerId;
            const mine = !correct && a.id === myAnswerId;
            return (
              <li
                key={a.id}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-3 py-2.5 text-sm leading-normal break-words",
                  correct && "border-ok bg-ok-bg font-semibold text-ink",
                  mine && "border-bad bg-bad-bg text-ink",
                  !correct && !mine && "border-line text-slate",
                )}
              >
                <span
                  className={cn(
                    "flex h-6.5 w-8 flex-none items-center justify-center rounded-lg text-xs font-extrabold",
                    correct ? "bg-ok text-white" : mine ? "bg-bad text-white" : "bg-bg text-slate",
                  )}
                >
                  F{a.position}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {a.text}
                  {mine && <span className="text-xs font-bold text-bad-text">{t("questions.yourAnswer")}</span>}
                  {correct && myAnswerId != null && (
                    <span className="text-xs font-bold text-ok-text">{t("questions.correctAnswer")}</span>
                  )}
                </span>
                {correct && (
                  <CheckIcon size={20} strokeWidth={2.6} className="flex-none text-ok-text" aria-label={t("questions.correctAnswer")} />
                )}
                {mine && (
                  <XIcon size={20} strokeWidth={2.6} className="flex-none text-bad-text" aria-label={t("questions.yourAnswer")} />
                )}
              </li>
            );
          })}
        </ul>

        {item.imageUrl && (
          <ZoomTrigger enabled={canZoom} onZoom={() => setZoomed(true)} className="relative aspect-4/3 w-full flex-none overflow-hidden rounded-2xl border border-line bg-img md:w-65">
            <Image src={item.imageUrl} alt={item.text} fill unoptimized={!canOptimizeImage(item.imageUrl)} sizes="(min-width: 768px) 260px, 100vw" className="object-contain" />
          </ZoomTrigger>
        )}
        {zoomed && item.imageUrl && <ImageZoom src={item.imageUrl} alt={item.text} onClose={() => setZoomed(false)} />}
      </div>

      {explanationsLocked ? (
        <LockedExplanation />
      ) : (
        item.explanation && (
          <p className="m-0 rounded-xl bg-bg px-4 py-3 text-sm leading-relaxed text-slate">
            <b className="text-ink">{t("questions.explanation")}: </b>
            {item.explanation}
          </p>
        )
      )}
      <MnemonicBlock mnemonic={item.mnemonic} mnemonicLocked={item.mnemonicLocked} />

      {onRemove && (
        <button
        type="button"
        onClick={onRemove}
        className="flex h-10 items-center gap-1.5 self-end rounded-xl border border-line px-3 text-[13px] font-bold text-slate hover:border-bad-line hover:bg-bad-bg hover:text-bad-text"
      >
        <XIcon size={16} strokeWidth={2.4} />
        {removeLabel}
      </button>
      )}
    </div>
  );
};
