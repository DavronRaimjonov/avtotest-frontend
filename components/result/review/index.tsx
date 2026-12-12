"use client";

import Image from "next/image";
import { canOptimizeImage } from "@/lib/image";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResultData, ReviewItem } from "@/@types";
import { MnemonicBlock } from "@/components/mnemonic";
import { ChevronDownIcon, ManualIcon } from "@/components/ui/icons";
import { ImageZoom, ZoomTrigger } from "@/components/ui/image-zoom";
import { useImageZoom } from "@/hooks/useImageZoom";
import { cn } from "@/lib/helpers";
import { BrandMark, BrandName } from "@/components/layout/logo";
import { LockedPanel } from "../locked-panel";

// Uzun testlarda (100/200) tahlil bo'lak-bo'lak ochiladi
const STEP = 20;

export type ReviewFilter = "all" | "wrong";
type Status = "correct" | "wrong" | "unanswered";

const statusOf = (i: ReviewItem): Status => (i.isCorrect ? "correct" : i.myAnswerId === null ? "unanswered" : "wrong");
const answerText = (item: ReviewItem, id: number | null) => item.answers.find((a) => a.id === id)?.text;
const anchor = (id: number) => `review-q-${id}`;

// Javoblar xaritasi + tahlil ro'yxati bitta sahifada (jamoaviy test natijasi)
export const ResultReview = ({
  result,
  explanationsLocked = false,
}: {
  result: Pick<ResultData, "review">;
  explanationsLocked?: boolean;
}) => {
  // Xaritadan tanlangan savol: ro'yxat shu savolni ochib, unga o'tadi
  const [target, setTarget] = useState<{ id: number; at: number } | null>(null);
  return (
    <>
      <AnswerMap review={result.review} onPick={(item) => setTarget({ id: item.id, at: Date.now() })} />
      <ReviewList review={result.review} explanationsLocked={explanationsLocked} target={target} heading />
    </>
  );
};

// Tahlil ro'yxati (dizayn 07/08): "Barchasi / Faqat xatolar" va savol kartalari.
// target — shu savolga o'tiladi (filtr va bo'lak kerak bo'lsa o'zgaradi); explanationsLocked — izoh o'rnida qulf bloki
export const ReviewList = ({
  review,
  explanationsLocked = false,
  target,
  initialFilter = "all",
  heading,
}: {
  review: ReviewItem[];
  explanationsLocked?: boolean;
  target?: { id: number; at: number } | null;
  initialFilter?: ReviewFilter;
  heading?: boolean;
}) => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<ReviewFilter>(initialFilter);
  const [shown, setShown] = useState(STEP);
  const wrongItems = review.filter((i) => !i.isCorrect);
  const list = filter === "wrong" ? wrongItems : review;
  const visible = list.slice(0, shown);

  // Tanlangan savol ko'rinadigan bo'lsin: kerak bo'lsa "Barchasi" ga o'tib, bo'lak kengaytiriladi
  const [handled, setHandled] = useState<number | null>(null);
  if (target && handled !== target.at) {
    setHandled(target.at);
    const item = review.find((i) => i.id === target.id);
    if (item) {
      const nextFilter: ReviewFilter = filter === "all" || !item.isCorrect ? filter : "all";
      const pool = nextFilter === "wrong" ? wrongItems : review;
      const index = pool.findIndex((i) => i.id === item.id);
      setFilter(nextFilter);
      setShown((s) => Math.max(s, Math.ceil((index + 1) / STEP) * STEP));
    }
  }

  useEffect(() => {
    if (!target) return;
    const el = document.getElementById(anchor(target.id));
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.focus({ preventScroll: true });
  }, [target]);

  const tabs = (
    <div className="flex max-w-full gap-1 self-start rounded-2xl border border-line bg-white p-1" role="group">
      {(
        [
          { v: "all", l: t("resultUi.all", { count: review.length }) },
          { v: "wrong", l: t("resultUi.onlyWrong", { count: wrongItems.length }) },
        ] as const
      ).map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={filter === o.v}
          onClick={() => {
            setFilter(o.v);
            setShown(STEP);
          }}
          className={cn(
            "h-10 min-w-0 truncate rounded-xl px-3.5 text-sm font-bold transition-colors sm:px-4",
            filter === o.v ? "bg-navy text-white" : o.v === "wrong" ? "text-bad-text hover:bg-bg" : "text-slate hover:bg-bg",
          )}
        >
          {o.l}
        </button>
      ))}
    </div>
  );

  return (
    <section aria-labelledby={heading ? "review-title" : undefined} aria-label={heading ? undefined : t("result.review.title")} className="flex min-w-0 flex-col gap-4">
      {heading ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="review-title" className="m-0 text-lg font-extrabold tracking-tight">
            {t("result.review.title")}
          </h2>
          {tabs}
        </div>
      ) : (
        tabs
      )}

      {list.length === 0 && (
        <p className="m-0 rounded-3xl border border-line bg-white p-4 text-sm text-muted lg:p-5">{t("result.review.noMistakes")}</p>
      )}

      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {visible.map((i) => (
          <ReviewCard key={i.id} item={i} explanationsLocked={explanationsLocked} />
        ))}
      </ul>

      {list.length > shown && (
        <button
          type="button"
          onClick={() => setShown((s) => s + STEP)}
          className="flex h-11 items-center justify-center gap-2 self-center rounded-xl border border-line bg-white px-5 text-sm font-bold text-ink hover:border-navy/30"
        >
          <ChevronDownIcon size={16} />
          {t("resultUi.showMore", { count: Math.min(STEP, list.length - shown) })}
        </button>
      )}
    </section>
  );
};

const badge: Record<Status, { solid: string; soft: string; card: string }> = {
  correct: { solid: "bg-ok text-white", soft: "bg-ok-bg text-ok-text", card: "border-ok-line" },
  wrong: { solid: "bg-bad text-white", soft: "bg-bad-bg text-bad-text", card: "border-bad-line" },
  unanswered: { solid: "bg-subtle text-white", soft: "bg-soft text-muted", card: "border-line" },
};

const pill = "rounded-full px-2.5 py-1 text-xs";

const ReviewCard = ({ item, explanationsLocked }: { item: ReviewItem; explanationsLocked: boolean }) => {
  const { t } = useTranslation();
  const status = statusOf(item);
  const tone = badge[status];
  const showExplanation = !explanationsLocked && !!item.explanation;
  const [zoomed, setZoomed] = useState(false);
  const canZoom = useImageZoom();

  return (
    <li
      id={anchor(item.id)}
      tabIndex={-1}
      className={cn(
        "flex min-w-0 scroll-mt-6 flex-col gap-3 rounded-3xl border bg-white p-4 outline-none focus-visible:ring-2 focus-visible:ring-navy lg:gap-4 lg:p-6",
        tone.card,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(pill, "font-extrabold", tone.solid)}>{t("result.review.number", { n: item.number })}</span>
        <span className={cn(pill, "font-bold", tone.soft)}>{t(`resultUi.status.${status}`)}</span>
        {item.topic && <span className={cn(pill, "max-w-full truncate bg-bg font-bold text-slate")}>{item.topic.name}</span>}
      </div>

      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <h3 className="m-0 min-w-0 flex-1 text-base leading-snug font-bold break-words text-ink lg:text-lg">{item.text}</h3>
        {item.imageUrl && (
          <ZoomTrigger enabled={canZoom} onZoom={() => setZoomed(true)} className="relative aspect-4/3 w-full max-w-80 flex-none overflow-hidden rounded-2xl border border-line bg-img sm:w-40">
            <Image src={item.imageUrl} alt="" fill unoptimized={!canOptimizeImage(item.imageUrl)} sizes="(min-width: 640px) 160px, 320px" className="object-contain" />
          </ZoomTrigger>
        )}
        {!item.imageUrl && <BrandTile label={t("test.noImage")} />}
        {zoomed && item.imageUrl && <ImageZoom src={item.imageUrl} alt={item.text} onClose={() => setZoomed(false)} />}
      </div>

      <div className="flex flex-wrap gap-2 text-sm font-semibold">
        {status === "correct" ? (
          <span className="max-w-full rounded-xl bg-ok-bg px-3 py-2 break-words text-ok-text">
            {t("result.review.yourAnswer", { text: answerText(item, item.myAnswerId) })}
          </span>
        ) : (
          <>
            <span className="max-w-full rounded-xl bg-bad-bg px-3 py-2 break-words text-bad-text">
              {item.myAnswerId === null
                ? t("result.review.noAnswer")
                : t("result.review.yourAnswer", { text: answerText(item, item.myAnswerId) })}
            </span>
            <span className="max-w-full rounded-xl bg-ok-bg px-3 py-2 break-words text-ok-text">
              {t("result.review.correct", { text: answerText(item, item.correctAnswerId) })}
            </span>
          </>
        )}
      </div>

      {explanationsLocked ? (
        <>
          <LockedPanel />
          <MnemonicBlock mnemonic={item.mnemonic} mnemonicLocked={item.mnemonicLocked} />
        </>
      ) : item.mnemonic ? (
        // 08 (3-savol): "Izoh: ..." qatori va tagida sariq "Eslab qolish uchun"
        <>
          {showExplanation && (
            <p className="m-0 rounded-2xl border border-line bg-white px-4 py-3 text-sm leading-relaxed break-words text-slate lg:px-5 lg:py-4">
              <b className="text-ink">{t("test.explanation")}:</b> {item.explanation}
            </p>
          )}
          <MnemonicBlock mnemonic={item.mnemonic} mnemonicLocked={false} />
        </>
      ) : (
        // 08 (7-savol): izoh va yopiq mnemonika bitta ramkada, chiziq bilan ajratilgan
        (showExplanation || item.mnemonicLocked) && (
          <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white">
            {showExplanation && (
              <div className="flex gap-3 p-4 lg:gap-4 lg:p-5">
                <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-tint-blue text-navy-2 lg:size-10">
                  <ManualIcon size={18} />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <b className="text-sm lg:text-base">{t("test.explanation")}</b>
                  <p className="m-0 text-sm leading-relaxed break-words text-slate">{item.explanation}</p>
                </div>
              </div>
            )}
            <MnemonicBlock
              mnemonic={null}
              mnemonicLocked={item.mnemonicLocked}
              variant="row"
              className={cn(showExplanation && "border-t border-line")}
            />
          </div>
        )
      )}
    </li>
  );
};

// "Javoblar xaritasi": yashil / qizil / javobsiz (chiziqli). Bosilsa — tahlildagi shu savolga.
// bare — telefonda kartasiz, sarlavha va izohsiz (M3); action — sarlavha yonidagi havola
export const AnswerMap = ({
  review,
  onPick,
  bare,
  action,
}: {
  review: ReviewItem[];
  onPick: (item: ReviewItem) => void;
  bare?: boolean;
  action?: React.ReactNode;
}) => {
  const { t } = useTranslation();
  const cell: Record<Status, string> = {
    correct: "border-ok-line bg-ok-bg text-ok-text",
    wrong: "border-bad-line bg-bad-bg text-bad-text",
    unanswered: cn("border-dashed border-pale bg-white text-subtle", bare && "max-lg:bg-transparent"),
  };
  const hasUnanswered = review.some((i) => statusOf(i) === "unanswered");

  return (
    <section
      aria-labelledby="map-title"
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-3xl border border-line bg-white p-4 lg:p-6",
        bare && "max-lg:gap-3 max-lg:border-0 max-lg:bg-transparent max-lg:p-0",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="map-title" className={cn("m-0 text-base font-extrabold tracking-tight lg:text-lg", bare && "max-lg:sr-only")}>
          {t("resultUi.map")}
        </h2>
        {action}
      </div>
      <div
        className={cn(
          "grid gap-1.5 sm:gap-2 xl:grid-cols-[repeat(20,minmax(0,1fr))]",
          bare ? "grid-cols-10" : "grid-cols-5 sm:grid-cols-10",
        )}
      >
        {review.map((i) => {
          const s = statusOf(i);
          return (
            <button
              key={i.id}
              type="button"
              onClick={() => onPick(i)}
              aria-label={`${t("resultUi.goTo", { n: i.number })} — ${t(`resultUi.status.${s}`)}`}
              className={cn(
                "flex h-10 min-w-0 items-center justify-center rounded-xl border text-[13px] font-bold tabular-nums transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:h-11 lg:text-sm",
                bare && "max-lg:rounded-lg max-lg:border-transparent max-sm:text-xs",
                cell[s],
              )}
            >
              {i.number}
            </button>
          );
        })}
      </div>
      <div
        className={cn("flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-muted", bare && "max-lg:hidden")}
        aria-hidden="true"
      >
        <Legend className="border-ok-line bg-ok-bg" label={t("resultUi.correct")} />
        <Legend className="border-bad-line bg-bad-bg" label={t("resultUi.wrong")} />
        {hasUnanswered && <Legend className="border-dashed border-pale bg-white" label={t("resultUi.unanswered")} />}
      </div>
    </section>
  );
};

const Legend = ({ className, label }: { className: string; label: string }) => (
  <span className="flex items-center gap-2">
    <span className={cn("size-3.5 rounded border", className)} />
    {label}
  </span>
);

// Rasmsiz savol: rasm o'rnida kichik brend kartasi (test ekranidagi BrandPlaceholder bilan bir xil uslub).
// Mobilda ixcham chiziq, sm+ da rasm bilan bir xil 4:3 karta
const BrandTile = ({ label }: { label: string }) => {
  const { t } = useTranslation();
  return (
    <div
      role="img"
      aria-label={label}
      className="flex w-full flex-none items-center gap-3 overflow-hidden rounded-2xl bg-navy px-4 py-3 text-white sm:aspect-4/3 sm:w-40 sm:flex-col sm:justify-center sm:gap-1.5 sm:px-3 sm:py-2 sm:text-center"
    >
      <BrandMark tone="dark" className="h-8 w-auto flex-none sm:h-9" />
      <div className="flex min-w-0 flex-col gap-0.5 sm:items-center">
        <BrandName tone="dark" className="text-base leading-tight sm:text-sm" />
        <p className="m-0 text-xs leading-snug font-bold text-pale sm:text-[10px]">
          {t("loginUi.heroStart")} <span className="text-accent">{t("loginUi.heroAccent")}</span> {t("loginUi.heroEnd")}
        </p>
      </div>
    </div>
  );
};
