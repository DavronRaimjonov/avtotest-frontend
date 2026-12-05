"use client";

import { useTranslation } from "react-i18next";
import type { ReviewSummary } from "@/@types";
import { LockIcon, PlayIcon, RepeatIcon } from "@/components/ui/icons";
import { useReviewQuery } from "@/hooks/useQuery";
import { MAX_TEST_COUNT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { useStartAttempt } from "@/request/mutation";
import { usePaywallStore } from "@/store/paywall.store";
import { reviewWhen } from "./when";

// Bosqichlar ranglari: 1-bosqich (yangi xato) — qizil, 2 — sariq, 3 — o'rganilishga yaqin (yashil)
export const STEP_TONES = ["bg-[#F47174]", "bg-accent", "bg-ok"];

// "Takrorlashni boshlash" (source: "review"): smart_review yo'q bo'lsa — paywall
export const useReviewStart = (data: ReviewSummary | undefined) => {
  const { start, isPending, variables } = useStartAttempt();
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  const onStart = () => {
    if (!data) return;
    if (data.locked) openPaywall("smart_review");
    else start({ source: "review", mode: "practice", count: Math.min(Math.max(data.dueNow, 1), MAX_TEST_COUNT) });
  };
  return { onStart, loading: isPending && variables?.source === "review" };
};

// Bosqichlar bo'yicha taqsimot (qizil · sariq · yashil)
export const StepBar = ({ byStep, className }: { byStep: number[]; className?: string }) => {
  const total = byStep.reduce((a, b) => a + b, 0);
  return (
    <span className={cn("flex h-3 gap-0 overflow-hidden rounded-full bg-soft", className)} aria-hidden="true">
      {total > 0 &&
        byStep.map((n, i) =>
          n > 0 ? <span key={i} className={STEP_TONES[i] ?? "bg-navy-2"} style={{ width: `${(n / total) * 100}%` }} /> : null,
        )}
    </span>
  );
};

// Aqlli takrorlash kartasi (GET /me/review): "Bugun 12 ta savol", o'rganilmoqda / o'rganildi, bosqichlar va
// "Takrorlashni boshlash". Tarifda smart_review yo'q — raqamlar ko'rinadi, tugma qulf → paywall.
// Hali xato bo'lmasa karta ko'rsatilmaydi (showEmpty — o'rniga izoh bilan bo'sh karta)
export const ReviewCard = ({ className, showEmpty }: { className?: string; showEmpty?: boolean }) => {
  const { t } = useTranslation();
  const { data, isPending, isError } = useReviewQuery();
  const { onStart, loading } = useReviewStart(data);

  if (isPending) return <span className={cn("block h-72 animate-pulse rounded-3xl bg-soft", className)} />;
  if (isError) return null;
  const empty = data.learning === 0 && data.learned === 0;
  if (empty && !showEmpty) return null;

  const due = data.dueNow > 0;

  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-3xl border border-line bg-white p-4 sm:p-6", className)}>
      <div className="flex items-center gap-4">
        <span className="flex size-11 flex-none items-center justify-center rounded-2xl bg-tint-blue text-navy-2">
          <RepeatIcon size={20} />
        </span>
        <h2 className="m-0 min-w-0 flex-1 text-base font-extrabold lg:text-lg">{t("reviewPage.title")}</h2>
        <span className="rounded-full bg-tint-blue px-2.5 py-1 text-xs font-extrabold text-navy-2">Pro</span>
      </div>

      {empty ? (
        <p className="m-0 text-sm leading-relaxed text-muted">{t("review.empty")}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <b
              className={cn(
                "leading-tight font-extrabold tracking-tight",
                due ? "text-xl lg:text-2xl" : "text-base lg:text-lg",
              )}
            >
              {due
                ? t("dash.reviewToday", { count: data.dueNow })
                : data.nextDueAt
                  ? t("review.nothingToday", { date: reviewWhen(data.nextDueAt, t) })
                  : t("reviewPage.nothing")}
            </b>
            <span className="text-sm text-muted">
              {t("review.learning")}: {data.learning} · {t("review.learned")}: {data.learned}
            </span>
          </div>
          <StepBar byStep={data.byStep} />
          <span className="text-[13px] font-semibold text-muted">{t("reviewPage.intervals")}</span>
          <button
            type="button"
            onClick={onStart}
            disabled={(!due && !data.locked) || loading}
            className={cn(
              "flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-50",
              data.locked ? "bg-soft text-ink hover:bg-tint-blue" : "btn-hover bg-navy text-white",
            )}
          >
            {data.locked ? <LockIcon size={18} strokeWidth={2.4} /> : <PlayIcon size={16} />}
            {loading ? t("common.starting") : data.locked ? t("reviewPage.proOnly") : t("review.start")}
          </button>
        </>
      )}
    </section>
  );
};

// Telefon bosh paneli: "Bugun takrorlash: 12 [Boshlash]" (xato bo'lmasa ko'rinmaydi)
export const ReviewCompact = () => {
  const { t } = useTranslation();
  const { data } = useReviewQuery();
  const { onStart, loading } = useReviewStart(data);
  if (!data || (data.learning === 0 && data.learned === 0)) return null;
  const due = data.dueNow > 0;

  return (
    <section className="flex items-center gap-3 rounded-3xl border border-line bg-white p-4">
      <RepeatIcon size={24} className="flex-none text-navy-2" />
      <b className="min-w-0 flex-1 text-base leading-snug font-extrabold">{t("dash.reviewShort", { count: data.dueNow })}</b>
      <button
        type="button"
        onClick={onStart}
        disabled={(!due && !data.locked) || loading}
        className="flex h-11 flex-none items-center gap-2 rounded-xl bg-navy px-4 text-sm font-extrabold text-white disabled:opacity-50"
      >
        {data.locked ? <LockIcon size={16} strokeWidth={2.4} /> : <PlayIcon size={14} />}
        {loading ? t("common.starting") : t("dash.start")}
      </button>
    </section>
  );
};
