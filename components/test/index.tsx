"use client";

import { Link } from "@/components/ui/link";
import { useParams } from "next/navigation";
import { useRouter } from "@/hooks/useRouter";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { AnswerBody, Attempt } from "@/@types";
import { useCountdown } from "@/hooks/useCountdown";
import { useAttemptQuery, useBookmarkIdsQuery } from "@/hooks/useQuery";
import { GUEST_ID } from "@/lib/constants";
import { getErrorCode, getErrorMessage } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { tgClosingConfirmation } from "@/lib/telegram";
import { GridIcon, RetryIcon, UsersIcon, WarningIcon } from "@/components/ui/icons";
import {
  useAnswerMutation,
  useFinishAttemptMutation,
  useGuestCheckMutation,
  useGuestFinishMutation,
  useStartAttempt,
  useToggleBookmarkMutation,
} from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { useExamStore } from "@/store/exam.store";
import { guestToAttempt, useGuestHydrated, useGuestStore } from "@/store/guest.store";
import { FinishDialog } from "./finish-dialog";
import { preloadQuestionImage } from "./question-image";
import { QuestionSheet } from "./question-sheet";
import { QuestionView } from "./question-view";
import { ReportDialog } from "./report-dialog";
import { TestFooter } from "./test-footer";
import { mistakesOf, TestHeader } from "./test-header";

// Vaqt tugagach yakunlash xato bersa — shuncha marta avtomatik qayta urinish
const FINISH_AUTO_RETRIES = 5;

// /test/guest — mehmon testi (holat brauzerda), /test/<uuid> — kirgan foydalanuvchi testi (serverda)
export const TestRunner = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  return attemptId === GUEST_ID ? <GuestTestRunner /> : <ServerTestRunner id={attemptId} />;
};

const ServerTestRunner = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: attempt, isPending, isError, error, refetch } = useAttemptQuery(id);
  const answer = useAnswerMutation(id);
  const finish = useFinishAttemptMutation(id);
  const finished = attempt?.status === "finished";
  const finishFailed = finish.isError;

  // Yakunlash xato berdi: server testni o'zi yakunlagan bo'lishi mumkin (vaqt tugagan) — holat qayta olinadi
  useEffect(() => {
    if (finishFailed) refetch();
  }, [finishFailed, refetch]);

  // Yakunlangan (yoki vaqti tugab server yakunlagan) test — natija sahifasiga
  useEffect(() => {
    if (finished) router.replace(ROUTES.result(id));
  }, [finished, id, router]);

  // Vkladkaga qaytilganda qolgan vaqt va holat serverdan yangilanadi
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && refetch();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refetch]);

  // Jamoaviy test urinishi bu yerda ochilmaydi — jamoaviy test sahifasiga
  if (isError && getErrorCode(error) === "GROUP_ATTEMPT") {
    return (
      <TestMessage title={t("test.openError")} text={getErrorMessage(error)}>
        <Link
          href={ROUTES.groupTests}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-bold text-white no-underline"
        >
          <UsersIcon size={16} />
          {t("groupTest.title")}
        </Link>
      </TestMessage>
    );
  }

  if (isError) {
    return (
      <TestMessage title={t("test.openError")} text={getErrorMessage(error)}>
        <button
          type="button"
          onClick={() => refetch()}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-bold text-white"
        >
          <RetryIcon size={16} />
          {t("common.retry")}
        </button>
      </TestMessage>
    );
  }

  if (isPending || finished) return <TestSkeleton />;

  return (
    <ActiveTest
      key={attempt.id}
      attempt={attempt}
      onAnswer={answer.mutate}
      onFinish={() => !finish.isPending && finish.mutate()}
      finishing={finish.isPending}
      finishError={finishFailed}
    />
  );
};

const GuestTestRunner = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const hydrated = useGuestHydrated();
  const test = useGuestStore((s) => s.test);
  const answers = useGuestStore((s) => s.answers);
  const hasResult = useGuestStore((s) => !!s.result);
  const expired = useGuestStore((s) => s.expired);
  const { start, isPending: restarting } = useStartAttempt();
  const finish = useGuestFinishMutation();
  // Imtihonda xatolar limitidan oshildi — darhol yakunlanadi
  const check = useGuestCheckMutation(() => finish.mutate(false));
  const attempt = useMemo(() => (test ? guestToAttempt(test, answers) : null), [test, answers]);

  // Test yakunlangan, lekin natijaga o'tilmagan bo'lsa (masalan, orqaga qaytilgan)
  useEffect(() => {
    if (hydrated && !test && hasResult) router.replace(ROUTES.result(GUEST_ID));
  }, [hydrated, test, hasResult, router]);

  if (!hydrated || (!test && hasResult)) return <TestSkeleton />;
  // Sessiya tugadi (guestToken eskirgan): xuddi shu sozlamalar bilan yangi test
  if (!attempt && expired) {
    return (
      <TestMessage title={t("test.guestExpired")} text={t("test.guestExpiredText")}>
        <button
          type="button"
          onClick={() => start(expired)}
          disabled={restarting}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-bold text-white disabled:opacity-60"
        >
          <RetryIcon size={16} />
          {t("test.guestRestart")}
        </button>
      </TestMessage>
    );
  }
  if (!attempt) return <TestMessage title={t("test.notFound")} text={t("test.notFoundText")} />;

  return (
    <ActiveTest
      key={test!.startedAt}
      attempt={attempt}
      guest
      onAnswer={check.mutate}
      onFinish={(timeUp) => !finish.isPending && !finish.isSuccess && finish.mutate(!!timeUp)}
      finishing={finish.isPending}
      finishError={finish.isError}
    />
  );
};

type ActiveProps = {
  attempt: Attempt;
  guest?: boolean;
  onAnswer: (body: AnswerBody) => void;
  // timeUp — taymer tugadi (mehmonda natijaga yuboriladi; kirganda server o'zi aniqlaydi)
  onFinish: (timeUp?: boolean) => void;
  finishing: boolean;
  // Oxirgi yakunlash so'rovi xato bilan tugadi (tarmoq, timeout): xabar va "Qayta urinish" ko'rsatiladi,
  // vaqt tugagan bo'lsa avtomatik ham qayta uriniladi
  finishError?: boolean;
  // Jamoaviy test: sarlavha (test nomi), orqaga havola, to'g'ri/xato ko'rsatilmaydi (blind)
  // va ochilgan savol haqida xabar (admin jonli ko'radi)
  title?: string;
  backHref?: string;
  blind?: boolean;
  onView?: (questionId: number) => void;
};

export const ActiveTest = ({
  attempt,
  guest,
  onAnswer,
  onFinish,
  finishing,
  finishError,
  title,
  backHref,
  blind,
  onView,
}: ActiveProps) => {
  const { t } = useTranslation();
  const current = useExamStore((s) => s.current);
  const setCurrent = useExamStore((s) => s.goTo);
  const bookmark = useToggleBookmarkMutation();
  const { data: bookmarks } = useBookmarkIdsQuery();
  const secondsLeft = useCountdown(attempt.deadline);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [finishRetries, setFinishRetries] = useState(0);
  const timeUp = secondsLeft === 0;

  const total = attempt.questions.length;
  const goTo = (i: number) => setCurrent(i, total);
  const question = attempt.questions[Math.min(current, total - 1)];
  const { wrong, max } = mistakesOf(attempt);
  const back = backHref ?? (attempt.source === "exam" ? ROUTES.exam : ROUTES.tests);

  // Davom ettirilgan testda (sahifa yangilansa ham) birinchi javobsiz savoldan boshlanadi
  const openFirst = useEffectEvent(() => {
    const i = attempt.questions.findIndex((q) => q.myAnswerId === null);
    setCurrent(i === -1 ? 0 : i, total);
  });
  useEffect(() => openFirst(), []);

  // Keyingi 2 ta savol rasmi fonda yuklanadi — "Keyingi" bosilganda rasm kutilmaydi
  const position = Math.min(current, total - 1);
  useEffect(() => {
    for (const q of attempt.questions.slice(position + 1, position + 3)) preloadQuestionImage(q.imageUrl);
  }, [attempt.questions, position]);

  // Mini App: test paytida Telegram oynasi tasodifan yopilmasin (test tugab sahifa almashganda o'chadi)
  useEffect(() => {
    tgClosingConfirmation(true);
    return () => tgClosingConfirmation(false);
  }, []);

  // Javobdan keyin avtomatik o'tilmaydi: keyingi savolga faqat "Keyingi" tugmasi, Enter yoki → bilan
  const pick = (answerId: number) => {
    // Javob ikkala rejimda qotadi: natija darhol ko'rsatiladi, o'zgartirib bo'lmaydi
    if (question.myAnswerId !== null || finishing) return;
    onAnswer({ questionId: question.id, answerId });
  };

  // Oldinroq tugatish (javobsiz savol qolgan) — tasdiq oynasi; hammasi yechilgan bo'lsa darhol.
  // Vaqt tugagan bo'lsa tasdiqsiz yakunlanadi (oyna bu holatda ko'rsatilmaydi)
  const requestFinish = () => {
    if (finishing) return;
    setSheetOpen(false);
    if (timeUp) onFinish(true);
    else if (attempt.answeredCount < attempt.questionCount) setConfirming(true);
    else onFinish(false);
  };

  // Ochilgan savol tashqariga xabar qilinadi (jamoaviy testda socket orqali adminga)
  const notifyView = useEffectEvent((questionId: number) => onView?.(questionId));
  const questionId = question?.id;
  useEffect(() => {
    if (questionId !== undefined) notifyView(questionId);
  }, [questionId]);

  // Vaqt tugasa test frontend tomonidan yakunlanadi (kirgan foydalanuvchida server ham o'zi tekshiradi)
  const onTimeOver = useEffectEvent(() => onFinish(true));
  useEffect(() => {
    if (timeUp) onTimeOver();
  }, [timeUp]);

  // Vaqt tugagach yakunlash xato bersa — ortib boruvchi kechikish bilan qayta uriniladi (2, 4, 8, 16, 30 s).
  // Shundan keyin faqat "Qayta urinish" tugmasi (cheksiz so'rov yuborilmasin)
  useEffect(() => {
    if (!timeUp || !finishError || finishing || finishRetries >= FINISH_AUTO_RETRIES) return;
    const timer = setTimeout(
      () => {
        setFinishRetries((n) => n + 1);
        onTimeOver();
      },
      Math.min(2000 * 2 ** finishRetries, 30_000),
    );
    return () => clearTimeout(timer);
  }, [timeUp, finishError, finishing, finishRetries]);

  // Imtihon markazidagi kabi F1–F9 bilan javob tanlash (Mac'da F-tugmalar Fn talab qilishi mumkin —
  // shuning uchun 1–9 raqamlari ham ishlaydi), Enter — keyingi savol, ← → bilan savollar orasida yurish.
  // Ochiq oyna (yakunlash, xabar, ro'yxat) bo'lsa — klaviatura oynaga tegishli
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (sheetOpen || confirming || reporting) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const m = /^F([1-9])$/.exec(e.key) ?? /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m) {
      // Brauzerning F1 (yordam), F5 (yangilash) kabi amallari ishlamasin
      e.preventDefault();
      const opt = question.answers.find((a) => a.position === Number(m[1]));
      if (opt) pick(opt.id);
    } else if (e.key === "Enter") {
      // Fokusdagi tugma (masalan, hozir bosilgan javob) qayta bosilmasin
      e.preventDefault();
      if (current < total - 1) goTo(current + 1);
    } else if (e.key === "ArrowRight") goTo(current + 1);
    else if (e.key === "ArrowLeft") goTo(current - 1);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const saved = !!bookmarks?.has(question.id);
  // "Saqlash" va "Xato haqida xabar" faqat kirganlarga — mehmonga kirish sahifasi (test sessionStorage'da qoladi)
  const requireLogin = (action: () => void) => () => {
    const { hasSession, openLogin } = useAuthStore.getState();
    if (hasSession) action();
    else openLogin(action);
  };
  const toggleBookmark = requireLogin(() => bookmark.mutate({ questionId: question.id, saved }));
  const openReport = requireLogin(() => setReporting(true));
  const status = blind
    ? t("groupTest.answered", { count: attempt.answeredCount, total: attempt.questionCount })
    : undefined;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <TestHeader
        attempt={attempt}
        guest={guest}
        title={title}
        backHref={back}
        current={current}
        secondsLeft={secondsLeft}
        finishing={finishing}
        blind={blind}
        onGo={goTo}
        onFinish={requestFinish}
        onOpenSheet={() => setSheetOpen(true)}
      />
      <main className="flex flex-1 flex-col">
        <QuestionView
          key={question.id}
          question={question}
          index={current}
          total={total}
          mode={attempt.mode}
          wrong={wrong}
          max={max}
          blind={blind}
          saved={saved}
          onPick={pick}
          onBookmark={toggleBookmark}
          onReport={openReport}
        />
      </main>
      {finishError && !finishing && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl bg-warn-bg px-4 py-3 text-sm font-semibold text-warn-text shadow-float"
        >
          <WarningIcon size={18} className="flex-none" />
          <p className="m-0 min-w-0 flex-1">
            {t(timeUp && finishRetries < FINISH_AUTO_RETRIES ? "test.finishFailedAuto" : "test.finishFailed")}
          </p>
          <button
            type="button"
            onClick={() => onFinish(timeUp)}
            className="flex h-10 flex-none items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <RetryIcon size={16} />
            {t("common.retry")}
          </button>
        </div>
      )}
      <TestFooter
        attempt={attempt}
        status={status}
        isFirst={current === 0}
        isLast={current === total - 1}
        finishing={finishing}
        saved={saved}
        onPrev={() => goTo(current - 1)}
        onNext={() => goTo(current + 1)}
        onFinish={requestFinish}
        onOpenSheet={() => setSheetOpen(true)}
        onBookmark={toggleBookmark}
        onReport={openReport}
      />

      {sheetOpen && (
        <QuestionSheet
          attempt={attempt}
          current={current}
          status={status}
          blind={blind}
          finishing={finishing}
          onGo={goTo}
          onFinish={requestFinish}
          onClose={() => setSheetOpen(false)}
        />
      )}
      {/* Vaqt tugagach tasdiq oynasi kerak emas — test o'zi yakunlanadi */}
      {confirming && secondsLeft !== 0 && (
        <FinishDialog
          attempt={attempt}
          finishing={finishing}
          onGo={goTo}
          onClose={() => setConfirming(false)}
          onConfirm={() => onFinish(false)}
        />
      )}
      {reporting && <ReportDialog questionId={question.id} onClose={() => setReporting(false)} />}
    </div>
  );
};

const TestMessage = ({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) => {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg p-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-tint-yellow text-navy">
        <WarningIcon size={22} />
      </span>
      <h1 className="m-0 text-xl font-extrabold tracking-tight lg:text-2xl">{title}</h1>
      <p className="m-0 max-w-md text-sm text-muted">{text}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {children}
        <Link
          href={ROUTES.tests}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-bold text-ink no-underline hover:border-navy/30"
        >
          <GridIcon size={16} />
          {t("testUi.toTests")}
        </Link>
      </div>
    </div>
  );
};

export const TestSkeleton = () => (
  <div className="flex min-h-dvh flex-col bg-bg" aria-busy="true">
    <div className="h-24 bg-navy lg:h-44 lg:border-b lg:border-line lg:bg-white" />
    <div className="mx-auto grid w-full max-w-350 gap-4 px-4 pt-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10 lg:px-6 lg:pt-8 xl:px-10">
      <div className="flex flex-col gap-3.5">
        <span className="h-5 w-32 animate-pulse rounded bg-soft max-lg:hidden" />
        <span className="h-16 animate-pulse rounded-xl bg-soft" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-16 animate-pulse rounded-2xl bg-soft lg:h-20" />
        ))}
      </div>
      <div className="aspect-4/3 animate-pulse rounded-3xl bg-soft max-lg:row-start-1" />
    </div>
  </div>
);
