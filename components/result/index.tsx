"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResultData } from "@/@types";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { attemptTitle } from "@/components/test/test-header";
import { ChevronLeftIcon, ChevronRightIcon, GridIcon, PlayIcon, RetryIcon, TelegramIcon, WarningIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useAccess } from "@/hooks/useAccess";
import { useRouter } from "@/hooks/useRouter";
import { useAttemptResultQuery, useExplanationsQuery } from "@/hooks/useQuery";
import { GUEST_ID } from "@/lib/constants";
import { formatDate, getErrorCode, getErrorMessage } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";
import { useGuestHydrated, useGuestStore } from "@/store/guest.store";
import { LockedPanel } from "./locked-panel";
import { AnswerMap, ReviewList } from "./review";
import { ResultStats } from "./stats";
import { ResultActions, ResultSummary } from "./summary";

// /result/guest — mehmon natijasi (sessionStorage), /result/<uuid> — serverdan
export const Result = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  return attemptId === GUEST_ID ? <GuestResult /> : <ServerResult id={attemptId} />;
};

const ServerResult = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const { data: result, isPending, isError, error, refetch, isRefetching } = useAttemptResultQuery(id);

  if (isPending) return <ResultSkeleton />;

  if (isError) {
    const code = getErrorCode(error);
    // Test hali tugamagan bo'lsa — davom ettirishga
    if (code === "ATTEMPT_NOT_FINISHED") {
      return (
        <ResultMessage title={t("result.unfinished")} text={t("result.unfinishedText")}>
          <ActionLink href={ROUTES.test(id)}>{t("result.continue")}</ActionLink>
        </ResultMessage>
      );
    }
    if (code === "NOT_FOUND" || code === "FORBIDDEN") {
      return <ResultMessage title={t("result.notFound")} text={t("result.notFoundText")} />;
    }
    // Internet yoki server xatosi — qayta urinish
    return (
      <ResultMessage title={t("resultUi.loadError")} text={getErrorMessage(error)}>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isRefetching}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-bold text-white disabled:opacity-60"
        >
          <RetryIcon size={16} />
          {t("common.retry")}
        </button>
      </ResultMessage>
    );
  }

  // Tarifsiz foydalanuvchida explanation doim null — izoh o'rniga qulf bloki
  return <ResultView result={result} explanationsLocked={!!result.explanationsLocked} />;
};

const GuestResult = () => {
  const { t } = useTranslation();
  const hydrated = useGuestHydrated();
  const result = useGuestStore((s) => s.result);

  if (!hydrated) return <ResultSkeleton />;
  if (!result) return <ResultMessage title={t("result.notFound")} text={t("result.guestNotFoundText")} />;
  return <GuestResultView result={result} />;
};

// Mehmonga izohlar berilmaydi: kirgach va tarifi bo'lsa shu natijaning izohlari (va mnemonikasi) yuklanadi.
// Tarifsizga /me/explanations so'rovi yuborilmaydi (server 403 qaytaradi) — qulf bloki ko'rinadi
const GuestResultView = ({ result }: { result: ResultData }) => {
  const { has, isLoading } = useAccess();
  const canExplain = has("explanations");
  const ids = useMemo(() => result.review.map((i) => i.id), [result.review]);
  const { data: explanations } = useExplanationsQuery(ids, canExplain);

  const withExplanations = useMemo(
    () =>
      explanations
        ? {
            ...result,
            review: result.review.map((i) => ({
              ...i,
              explanation: explanations.get(i.id)?.explanation ?? null,
              mnemonic: explanations.get(i.id)?.mnemonic ?? null,
              mnemonicLocked: explanations.get(i.id)?.mnemonicLocked ?? false,
            })),
          }
        : result,
    [result, explanations],
  );
  return <ResultView result={withExplanations} explanationsLocked={!canExplain && !isLoading} />;
};

// "25.11.2026, 14:20"
const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${formatDate(iso)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// ?view=review — "javoblar tahlili" (07/08), ?q=<savol id> — shu savolga o'tiladi. Mehmonda tahlil natija ostida (30)
const ResultView = ({ result, explanationsLocked = false }: { result: ResultData; explanationsLocked?: boolean }) => {
  const params = useSearchParams();
  if (result.guest) return <GuestView result={result} explanationsLocked={explanationsLocked} />;
  if (params.get("view") === "review") {
    const q = Number(params.get("q"));
    return <ReviewView result={result} explanationsLocked={explanationsLocked} focusId={Number.isFinite(q) && q > 0 ? q : null} />;
  }
  return <SummaryView result={result} explanationsLocked={explanationsLocked} />;
};

const reviewHref = (id: string, q?: number) => `${ROUTES.result(id)}?view=review${q ? `&q=${q}` : ""}`;

// Dizayn 06 (kompyuter) va M3 (telefon): natija kartasi, 4 ko'rsatkich, javoblar xaritasi
const SummaryView = ({ result, explanationsLocked }: { result: ResultData; explanationsLocked: boolean }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { attemptId } = useParams<{ attemptId: string }>();
  const title = attemptTitle(t, result);
  const finishedAt = "finishedAt" in result && typeof result.finishedAt === "string" ? result.finishedAt : null;
  const subtitle = [finishedAt && formatDateTime(finishedAt), t(`mode.${result.mode}.title`)].filter(Boolean).join(" · ");
  const back = result.source === "exam" ? ROUTES.exam : ROUTES.tests;

  return (
    <PageContainer className="max-lg:pb-44">
      {/* M3: "‹ Real imtihon" */}
      <Link
        href={back}
        className="-ml-1 flex min-w-0 items-center gap-1 self-start rounded-lg py-1 pr-2 text-base font-bold text-slate no-underline hover:text-ink lg:hidden"
      >
        <ChevronLeftIcon size={18} className="flex-none" />
        <span className="truncate">{title}</span>
      </Link>
      <PageHeader className="max-lg:hidden" title={t("resultUi.title", { title })} subtitle={subtitle} />
      <ResultSummary result={result} variant="hero" />
      <ResultStats result={result} className="max-lg:hidden" />
      <AnswerMap
        review={result.review}
        bare
        onPick={(item) => router.push(reviewHref(attemptId, item.id))}
        action={
          <Link
            href={reviewHref(attemptId)}
            className="ml-auto flex items-center gap-1 rounded-lg text-sm font-bold text-navy-2 no-underline hover:underline"
          >
            {t("resultUi.openReview")}
            <ChevronRightIcon size={16} />
          </Link>
        }
      />
      {explanationsLocked && <LockedPanel compact className="w-full max-w-md self-center lg:hidden" />}

      {/* M3: pastki panel — "Xatolarni qayta yechish", "Yangi test" (pastki menyu ustida) */}
      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-white px-4 py-3 lg:hidden">
        <ResultActions result={result} variant="bar" className="mx-auto max-w-lg" />
      </div>
    </PageContainer>
  );
};

// Dizayn 07/08: "Variant 11 — javoblar tahlili", tablar va savol kartalari
const ReviewView = ({
  result,
  explanationsLocked,
  focusId,
}: {
  result: ResultData;
  explanationsLocked: boolean;
  focusId: number | null;
}) => {
  const { t } = useTranslation();
  const { attemptId } = useParams<{ attemptId: string }>();
  const title = attemptTitle(t, result);
  const subtitle = [
    explanationsLocked && t("resultUi.freeUser"),
    t("resultUi.reviewSubtitle", { correct: result.correctCount, total: result.questionCount, percent: result.percent }),
    !explanationsLocked && t(result.passed ? "resultUi.passed" : "resultUi.failed"),
  ]
    .filter(Boolean)
    .join(" · ");
  const [target] = useState(() => (focusId ? { id: focusId, at: 1 } : null));

  return (
    <PageContainer>
      <Link
        href={ROUTES.result(attemptId)}
        className="-ml-1 flex items-center gap-1 self-start rounded-lg py-1 pr-2 text-sm font-bold text-slate no-underline hover:text-ink lg:-mb-4"
      >
        <ChevronLeftIcon size={16} />
        {t("resultUi.backToResult")}
      </Link>
      <PageHeader title={t("resultUi.reviewTitle", { title })} subtitle={subtitle} />
      <ReviewList review={result.review} explanationsLocked={explanationsLocked} target={target} />
    </PageContainer>
  );
};

// Dizayn 30: mehmon natijasi — kirish banneri, oq natija kartasi va savollar tahlili (avval xatolar)
const GuestView = ({ result, explanationsLocked }: { result: ResultData; explanationsLocked: boolean }) => {
  const { t } = useTranslation();
  const title = attemptTitle(t, result);
  const hasMistakes = result.review.some((i) => !i.isCorrect);

  return (
    <PageContainer>
      <PageHeader title={t("resultUi.title", { title })} subtitle={t("resultUi.guestSubtitle")} />
      <GuestBanner />
      <ResultSummary result={result} variant="card" />
      <ReviewList review={result.review} explanationsLocked={explanationsLocked} initialFilter={hasMistakes ? "wrong" : "all"} />
    </PageContainer>
  );
};

// Mehmon natijasi saqlanmaydi — Telegram orqali kirishga taklif (bot o'chiq bo'lsa oddiy kirish)
const GuestBanner = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openLogin = useAuthStore((s) => s.openLogin);
  const telegramOff = useAuthStore((s) => s.telegramOff);
  if (hasSession) return null;

  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-navy p-4 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-4 lg:px-6 lg:py-5">
      <p className="m-0 min-w-0 text-sm leading-relaxed font-bold lg:text-base">{t("resultUi.guestBanner")}</p>
      <button
        type="button"
        onClick={() => openLogin(undefined, telegramOff ? "login" : "telegram")}
        className="btn-hover flex h-11 flex-none items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-5 text-sm font-bold text-white"
      >
        <TelegramIcon size={18} />
        {t(telegramOff ? "result.guestLogin" : "auth.telegram.button")}
      </button>
    </div>
  );
};

const ActionLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link
    href={href}
    className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white no-underline"
  >
    <PlayIcon size={16} />
    {children}
  </Link>
);

const ResultMessage = ({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) => {
  const { t } = useTranslation();
  return (
    <PageContainer>
      <div role="alert" className="flex flex-col items-start gap-3 rounded-3xl border border-line bg-white p-4 sm:p-6 lg:p-8">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-tint-yellow text-navy">
          <WarningIcon size={22} />
        </span>
        <h1 className="m-0 text-xl font-extrabold tracking-tight lg:text-2xl">{title}</h1>
        <p className="m-0 max-w-xl text-sm text-muted">{text}</p>
        <div className="flex flex-wrap gap-3">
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
    </PageContainer>
  );
};

export const ResultSkeleton = () => (
  <PageContainer>
    <div className="flex flex-col gap-2" aria-busy="true">
      <span className="h-8 w-72 max-w-full animate-pulse rounded-lg bg-soft" />
      <span className="h-5 w-48 animate-pulse rounded bg-soft" />
    </div>
    <span className="h-72 animate-pulse rounded-3xl bg-soft lg:h-64" />
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="h-28 animate-pulse rounded-3xl bg-soft lg:h-32" />
      ))}
    </div>
    <span className="h-48 animate-pulse rounded-3xl bg-soft" />
  </PageContainer>
);
