"use client";

import { useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { Attempt, AttemptQuestion } from "@/@types";
import { BrandMark } from "@/components/layout/logo";
import { CheckIcon, ChevronLeftIcon, ClockIcon, LogoutIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { TEST_LANGS, TIMER_WARN_SEC } from "@/lib/constants";
import { cn, formatTime, percent } from "@/lib/helpers";

type Props = {
  attempt: Attempt;
  guest?: boolean;
  // Berilmasa manba nomi (Variant 4, Real imtihon, ...); jamoaviy testda test nomi
  title?: string;
  backHref: string;
  current: number;
  // Mashq rejimida null — taymer ko'rsatilmaydi
  secondsLeft: number | null;
  finishing: boolean;
  // Jamoaviy test: to'g'ri/xato ko'rsatilmaydi
  blind?: boolean;
  onGo: (index: number) => void;
  onFinish: () => void;
  // Mobil: savollar ro'yxati oynasi
  onOpenSheet: () => void;
};

// Savollar navigatsiyasi sahifasi: 100/200 savollik testda tugmalar 20 tadan ko'rsatiladi (API-app.md §3)
export const NAV_PAGE = 20;

// "Variant 4" yoki manba nomi (Real imtihon, Xatolar ustida ishlash, ...). Mehmon natijasida source bo'lmaydi
// t hook'dan beriladi: serverda har so'rovning o'z i18n instance'i bor
export const attemptTitle = (t: TFunction, a: { variant: Attempt["variant"]; source?: Attempt["source"] }) =>
  a.variant ? t("source.variant", { number: a.variant.number }) : t(`source.${a.source ?? "random"}`);

// Savol tugmasi rangi (API-app.md §2.5: navigatsiya ranglari)
export const navTone = (q: Pick<AttemptQuestion, "myAnswerId" | "isCorrect">) => {
  if (q.isCorrect === true) return "bg-ok-bg border-ok-line text-ok-text";
  if (q.isCorrect === false) return "bg-bad-bg border-bad-line text-bad-text";
  if (q.myAnswerId !== null) return "bg-tint-blue border-pale text-navy-2";
  return "bg-white border-line text-slate";
};

// Imtihondagi "Xatolar: 1 / 2". max — ruxsat etilgan xatolar (mashqda null)
export const mistakesOf = (a: Attempt) => {
  const wrong = a.questions.filter((q) => q.isCorrect === false).length;
  const max = a.maxMistakes ?? (a.mistakesLeft !== null ? wrong + a.mistakesLeft : null);
  return { wrong, max: a.mode === "exam" ? max : null };
};

// Mobil sarlavhadagi chiziqchalar rangi (to'q fonda)
const dashTone = (q: AttemptQuestion, isCurrent: boolean) => {
  if (isCurrent) return "bg-accent";
  if (q.isCorrect === true) return "bg-ok";
  if (q.isCorrect === false) return "bg-bad-line";
  if (q.myAnswerId !== null) return "bg-pale";
  return "bg-white/15";
};

export const TestHeader = ({
  attempt,
  guest,
  title,
  backHref,
  current,
  secondsLeft,
  finishing,
  blind,
  onGo,
  onFinish,
  onOpenSheet,
}: Props) => {
  const { t } = useTranslation();
  const langLabel = TEST_LANGS.find((l) => l.value === attempt.lang)?.label;
  const name = title ?? attemptTitle(t, attempt);
  const total = attempt.questions.length;
  const { wrong, max } = mistakesOf(attempt);
  const showMistakes = !blind && max !== null;
  // Mobil chiziqchalar — joriy savol turgan 20 talik bo'lak
  const pageStart = Math.floor(current / NAV_PAGE) * NAV_PAGE;
  const dashes = attempt.questions.slice(pageStart, pageStart + NAV_PAGE);

  const subtitle =
    attempt.mode === "exam" && attempt.timeLimitSec
      ? t("testUi.examSubtitle", {
          mode: t("mode.exam.title"),
          count: attempt.questionCount,
          min: Math.round(attempt.timeLimitSec / 60),
        })
      : `${t(`mode.${attempt.mode}.title`)} · ${langLabel ?? ""}`;

  return (
    <header>
      {/* Mobil: to'q ko'k panel — orqaga, "Real imtihon · 11/20", xatolar, taymer, chiziqchali progress */}
      <div className="flex flex-col gap-3.5 bg-navy px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-4 text-white lg:hidden">
        <div className="flex items-center gap-2">
          <Link
            href={backHref}
            aria-label={t("testUi.exit")}
            className="-ml-1 flex size-10 flex-none items-center justify-center rounded-xl text-white hover:bg-white/10"
          >
            <ChevronLeftIcon size={22} />
          </Link>
          <b className="min-w-0 flex-1 truncate text-base leading-tight">
            {name} · {current + 1}/{total}
          </b>
          {showMistakes && <MistakesPill wrong={wrong} max={max} tone="dark" />}
          {secondsLeft !== null && <Timer secondsLeft={secondsLeft} tone="dark" />}
        </div>
        <button
          type="button"
          onClick={onOpenSheet}
          aria-haspopup="dialog"
          aria-label={t("testUi.navigator")}
          className="flex gap-1 rounded py-1"
        >
          {dashes.map((q, i) => (
            <span
              key={q.id}
              className={cn(
                "h-1.5 min-w-0 flex-1 rounded-full",
                dashTone(blind ? { ...q, isCorrect: null } : q, pageStart + i === current),
              )}
            />
          ))}
        </button>
        {guest && <span className="text-xs font-semibold text-accent">{t("test.guest")}</span>}
      </div>

      {/* Kompyuter: oq panel — belgi, nom, xatolar, taymer, Chiqish / Yakunlash, progress va savollar */}
      <div className="border-b border-line bg-white max-lg:hidden">
        <div className="mx-auto flex max-w-350 flex-col gap-3.5 px-6 pt-4 pb-4 xl:px-10">
          <div className="flex items-center gap-4">
            <BrandMark tone="light" className="h-9 w-auto flex-none" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <b className="truncate text-base leading-tight xl:text-lg">{name}</b>
              <span className="truncate text-[13px] text-muted">{subtitle}</span>
              {guest && <span className="text-xs font-semibold text-warn-text">{t("test.guest")}</span>}
            </div>
            <div className="ml-auto flex flex-none items-center gap-2 xl:gap-3">
              {showMistakes && <MistakesPill wrong={wrong} max={max} tone="light" />}
              {secondsLeft !== null && <Timer secondsLeft={secondsLeft} tone="light" />}
              <Link
                href={backHref}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink no-underline hover:border-navy/30 xl:px-5"
              >
                <LogoutIcon size={16} />
                {t("testUi.exit")}
              </Link>
              <button
                type="button"
                onClick={onFinish}
                disabled={finishing}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white disabled:opacity-60 xl:px-5"
              >
                <CheckIcon size={16} />
                {finishing ? t("test.finishing") : t("test.finish")}
              </button>
            </div>
          </div>

          <span
            role="progressbar"
            aria-label={t("testUi.progress")}
            aria-valuemin={0}
            aria-valuemax={attempt.questionCount}
            aria-valuenow={attempt.answeredCount}
            className="block h-2 overflow-hidden rounded-full bg-soft"
          >
            <span
              className="block h-full rounded-full bg-accent transition-[width]"
              style={{ width: `${percent(attempt.answeredCount, attempt.questionCount)}%` }}
            />
          </span>

          <nav aria-label={t("test.questions")}>
            <QuestionNav questions={attempt.questions} current={current} onGo={onGo} blind={blind} layout="row" />
          </nav>
        </div>
      </div>
    </header>
  );
};

// Savollar tugmalari (kompyuter sarlavhasi va mobil ro'yxat oynasi). 20 tadan ko'p bo'lsa — bo'laklar bo'yicha
export const QuestionNav = ({
  questions,
  current,
  onGo,
  blind,
  layout,
}: {
  questions: AttemptQuestion[];
  current: number;
  onGo: (index: number) => void;
  blind?: boolean;
  layout: "row" | "grid";
}) => {
  const { t } = useTranslation();
  const pages = Math.ceil(questions.length / NAV_PAGE);
  const currentPage = Math.floor(current / NAV_PAGE);
  // Foydalanuvchi boshqa bo'lakni ochgan bo'lsa — o'sha, joriy savol o'zgarsa joriy savol bo'lagiga qaytadi
  const [picked, setPicked] = useState<{ page: number; at: number } | null>(null);
  const page = picked && picked.at === current ? picked.page : currentPage;
  const start = page * NAV_PAGE;
  const list = questions.slice(start, start + NAV_PAGE);

  return (
    <div className="flex flex-col gap-3">
      {pages > 1 && (
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label={t("testUi.navPages")}>
          {Array.from({ length: pages }, (_, p) => {
            const from = p * NAV_PAGE + 1;
            const to = Math.min((p + 1) * NAV_PAGE, questions.length);
            const answered = questions.slice(p * NAV_PAGE, to).every((q) => q.myAnswerId !== null);
            return (
              <button
                key={p}
                type="button"
                aria-pressed={p === page}
                onClick={() => setPicked({ page: p, at: current })}
                className={cn(
                  "h-10 flex-none rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition-colors",
                  p === page
                    ? "border-navy bg-navy text-white"
                    : answered
                      ? "border-line bg-soft text-muted"
                      : "border-line bg-white text-slate hover:border-navy/30",
                )}
              >
                {from}–{to}
              </button>
            );
          })}
        </div>
      )}
      <div className={layout === "row" ? "flex flex-wrap gap-2" : "grid grid-cols-5 gap-2 sm:grid-cols-10"}>
        {list.map((q, i) => {
          const index = start + i;
          const isCurrent = index === current;
          return (
            <button
              key={q.id}
              type="button"
              aria-label={t("test.questionNav", { n: q.number })}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onGo(index)}
              className={cn(
                "h-10 min-w-0 rounded-xl border px-1 text-sm font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
                layout === "row" && "min-w-11 xl:h-11 xl:min-w-12",
                isCurrent ? "border-navy bg-navy text-white" : navTone(blind ? { ...q, isCorrect: null } : q),
              )}
            >
              {q.number}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// "Xatolar: 1 / 2" — oxirgi ruxsat etilgan xatoda kuchliroq qizil
export const MistakesPill = ({ wrong, max, tone }: { wrong: number; max: number; tone: "light" | "dark" }) => {
  const { t } = useTranslation();
  const last = wrong >= max;
  return (
    <span
      className={cn(
        "flex flex-none items-center font-extrabold whitespace-nowrap tabular-nums",
        tone === "dark"
          ? cn("h-8 rounded-full px-2.5 text-xs", last ? "bg-bad/30 text-bad-line" : "bg-white/10 text-bad-line")
          : cn("h-11 rounded-xl px-4 text-sm text-bad-text", last ? "bg-tint-red" : "bg-bad-bg"),
      )}
    >
      {t("testUi.mistakes", { wrong, max })}
    </span>
  );
};

// Imtihonda qolgan vaqt (5 daqiqadan kam — qizil)
const Timer = ({ secondsLeft, tone }: { secondsLeft: number; tone: "light" | "dark" }) => {
  const { t } = useTranslation();
  const warn = secondsLeft < TIMER_WARN_SEC;
  return (
    <span
      role="timer"
      aria-label={t("test.timeLeft")}
      className={cn(
        "flex flex-none items-center gap-1.5 font-extrabold tabular-nums",
        tone === "dark"
          ? cn("h-8 rounded-full bg-white/10 px-2.5 text-xs", warn ? "text-bad-line" : "text-accent")
          : cn("h-11 gap-2 rounded-xl px-4 text-sm", warn ? "bg-bad-bg text-bad-text" : "bg-bg text-ink"),
      )}
    >
      <ClockIcon size={tone === "dark" ? 14 : 16} strokeWidth={2.2} />
      {formatTime(secondsLeft)}
    </span>
  );
};
