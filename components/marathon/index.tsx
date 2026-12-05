"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExamMode, Marathon as MarathonData } from "@/@types";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { focusRing, formatCount, ProgressBar, Segmented } from "@/components/tests-hub/parts";
import { LoginIcon, PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { QueryError, Skeleton, StateCard, stateBtn } from "@/components/ui/states";
import { useMarathonQuery } from "@/hooks/useQuery";
import { EXAM_MODES } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { requireLogin } from "@/store/login-required.store";

// Bo'lak hajmlari (backend 1–500 qabul qiladi)
const CHUNK_SIZES = [10, 20, 50, 100] as const;
type ChunkSize = (typeof CHUNK_SIZES)[number];

// Marafon (/marathon, dizayn 43): butun baza tartib bilan, bo'laklab. GET /me/marathon — progress va
// tugallanmagan bo'lak; keyingi bo'lak — POST /attempts { source: "marathon", count }. Faqat kirganlarga (bepul)
export const Marathon = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);

  return (
    <PageContainer>
      <PageHeader title={t("marathon.title")} subtitle={t("marathon.subtitleV2")} />
      {hasSession ? (
        <MarathonBody />
      ) : (
        <StateCard
          icon="🏁"
          title={t("marathon.loginTitle")}
          text={t("marathon.loginText")}
          action={
            <button
              type="button"
              onClick={() => requireLogin("source")}
              className={cn(stateBtn, focusRing)}
            >
              <LoginIcon size={18} />
              {t("common.login")}
            </button>
          }
        />
      )}
    </PageContainer>
  );
};

const GRID = "grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:gap-5";

const MarathonBody = () => {
  const query = useMarathonQuery();
  if (query.isError) return <QueryError error={query.error} onRetry={() => query.refetch()} />;
  if (query.isPending)
    return (
      <div className={GRID} aria-busy="true">
        <Skeleton className="h-72 rounded-3xl" />
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  return (
    <div className={GRID}>
      <ProgressCard data={query.data} />
      <NextChunk data={query.data} />
    </div>
  );
};

// Chap: "420 / 1 353 savol", progress, foiz, aniqlik, aylana va tugallanmagan bo'lak
const ProgressCard = ({ data }: { data: MarathonData }) => {
  const { t } = useTranslation();
  const open = data.inProgress;
  // Tugallanmagan bo'lak savollari position ga kirgan (backend: bo'lakka tushgan savollar o'tilgan hisoblanadi):
  // "421–440" = position − count + 1 … position. Aylana boshiga o'tgan bo'lakda oraliq ko'rsatilmaydi
  const openRange =
    open && open.questionCount > 0 && data.position >= open.questionCount
      ? { from: formatCount(data.position - open.questionCount + 1), to: formatCount(data.position) }
      : null;

  return (
    <section
      aria-labelledby="marathon-progress-title"
      className="flex min-w-0 flex-col gap-4 rounded-3xl bg-navy p-4 text-white sm:p-6"
    >
      <h2
        id="marathon-progress-title"
        className="m-0 text-xs font-extrabold tracking-widest text-white/70 uppercase"
      >
        {t("marathon.lap", { n: data.laps + 1 })}
      </h2>

      <p className="m-0 flex flex-wrap items-baseline gap-x-2">
        <b className="text-2xl leading-none font-extrabold tabular-nums lg:text-[32px]">{formatCount(data.position)}</b>
        <span className="text-base font-bold text-white/70 tabular-nums lg:text-lg">
          {t("marathon.ofTotal", { total: formatCount(data.total) })}
        </span>
      </p>

      <div className="flex flex-col gap-2">
        <ProgressBar
          value={data.percent}
          tone="bg-accent"
          className="h-2 bg-white/15"
          label={t("marathon.passed", { n: data.percent })}
        />
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] text-white/80">
          <span>{t("marathon.passed", { n: data.percent })}</span>
          {data.correctRate != null && <span>{t("marathon.accuracy", { n: data.correctRate })}</span>}
        </div>
      </div>

      {open && (
        <div className="flex min-w-0 flex-col gap-3 rounded-2xl bg-white/8 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <b className="text-sm">{t("marathon.unfinished")}</b>
            <span className="text-xs text-white/75 tabular-nums">
              {openRange && `${t("marathon.range", openRange)} · `}
              {t("marathon.unfinishedMeta", { answered: open.answeredCount, count: open.questionCount })}
            </span>
          </div>
          <Link
            href={ROUTES.test(open.attemptId)}
            className="btn-hover flex h-11 flex-none items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-extrabold text-navy no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <PlayIcon size={16} />
            {t("testsHub.continue")}
          </Link>
        </div>
      )}
    </section>
  );
};

// O'ng: keyingi bo'lak — hajm, rejim va "441–460 savollarni boshlash"
const NextChunk = ({ data }: { data: MarathonData }) => {
  const { t } = useTranslation();
  const [count, setCount] = useState<ChunkSize>(20);
  const [mode, setMode] = useState<ExamMode>("practice");
  const { start, isPending } = useStartAttempt();

  // Aylana tugagan bo'lsa (position === total) keyingisi boshidan boshlanadi
  const base = data.total > 0 && data.position >= data.total ? 0 : data.position;
  const from = base + 1;
  const to = data.total > 0 ? Math.min(base + count, data.total) : base + count;

  return (
    <section
      aria-labelledby="marathon-next-title"
      className="flex min-w-0 flex-col gap-4 rounded-3xl border border-line bg-white p-4 sm:p-6"
    >
      <h2 id="marathon-next-title" className="m-0 text-base font-extrabold text-ink sm:text-lg">
        {t("marathon.nextTitle")}
      </h2>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-bold text-muted">{t("marathon.count")}</span>
        <Segmented
          label={t("marathon.count")}
          value={count}
          onChange={setCount}
          className="border border-line bg-white sm:w-fit"
          itemClassName="min-h-10 sm:px-5"
          options={CHUNK_SIZES.map((n) => ({ value: n, label: n }))}
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-bold text-muted">{t("testsHub.mode")}</span>
        <Segmented
          label={t("testsHub.mode")}
          value={mode}
          onChange={setMode}
          className="border border-line bg-white sm:w-fit"
          itemClassName="min-h-10 sm:px-5"
          options={EXAM_MODES.map((m) => ({ value: m, label: t(`testsHub.modes.${m}`) }))}
        />
      </div>

      <button
        type="button"
        disabled={isPending}
        onClick={() => start({ source: "marathon", mode, count })}
        className={cn(
          "btn-hover flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-navy px-4 py-2 text-center text-sm font-extrabold text-white tabular-nums disabled:opacity-60",
          focusRing,
        )}
      >
        <PlayIcon size={16} />
        {isPending ? t("common.starting") : t("marathon.next", { from: formatCount(from), to: formatCount(to) })}
      </button>

      <p className="m-0 text-xs leading-snug text-muted">{t("marathon.note")}</p>
    </section>
  );
};
