"use client";

import { useTranslation } from "react-i18next";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { DEFAULT_TEST_SIZES } from "@/components/tests-hub/random-panel";
import { focusRing } from "@/components/tests-hub/parts";
import { LockIcon, LoginIcon, PlayIcon } from "@/components/ui/icons";
import { EmptyState, QueryError, Skeleton, StateCard, stateBtn } from "@/components/ui/states";
import { useGuestLimits } from "@/hooks/useGuestLimits";
import { useHardQuestionsQuery, useMetaQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { useStartAttempt } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { requireLogin } from "@/store/login-required.store";
import { HardList } from "./hard-list";
import { HardProgress } from "./hard-progress";

// Qiyin savollar (/hard, dizayn 38): "24 / 100" progress, xato / yangi soni, "Test: 20 ta" va ro'yxat.
// GET /me/hard-questions (limit=100, filtr mahalliy). Test — POST /attempts { source: "hard", mode: "practice" }:
// avval o'zlashtirilmaganlar. Mehmonga — "Kirish kerak" oynasi (useStartAttempt ichida)
export const HardQuestions = () => {
  const { t } = useTranslation();

  return (
    <PageContainer>
      <PageHeader title={t("hardPage.title")} subtitle={t("hardPage.subtitleV2")} />
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 lg:gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
        <ProgressArea />
        <StartCard />
      </ul>
      <ListArea />
    </PageContainer>
  );
};

// Yuqori qator (3 katak): mehmonga — kirish kartasi (so'rov ketmaydi), kirganga — progress
const ProgressArea = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const query = useHardQuestionsQuery();
  const wide = "col-span-2 xl:col-span-3";

  if (!hasSession)
    return (
      <li className={wide}>
        <StateCard
          icon="🔐"
          title={t("hard.loginTitle")}
          text={t("hard.loginText")}
          className="h-full py-6 lg:py-8"
          action={
            <button type="button" onClick={() => requireLogin("hard")} className={cn(stateBtn, focusRing)}>
              <LoginIcon size={18} />
              {t("common.login")}
            </button>
          }
        />
      </li>
    );
  if (query.isError)
    return (
      <li className={wide}>
        <QueryError error={query.error} onRetry={() => query.refetch()} />
      </li>
    );
  if (query.isPending)
    return (
      <>
        <li className="col-span-2 xl:col-span-1" aria-busy="true">
          <Skeleton className="h-32 rounded-3xl" />
        </li>
        <li aria-hidden="true">
          <Skeleton className="h-32 rounded-3xl" />
        </li>
        <li aria-hidden="true">
          <Skeleton className="h-32 rounded-3xl" />
        </li>
      </>
    );
  if (query.data.total === 0)
    return (
      <li className={wide}>
        <EmptyState icon="📊" title={t("hard.empty")} text={t("hard.emptyText")} className="h-full py-6 lg:py-8" />
      </li>
    );
  return <HardProgress data={query.data} />;
};

// "Test: 20 ta" (dizayn 38): eng kichik hajm, mashq rejimida; avval o'zlashtirilmaganlar
const StartCard = () => {
  const { t } = useTranslation();
  const { data: meta } = useMetaQuery();
  const count = (meta?.testSizes?.length ? meta.testSizes : DEFAULT_TEST_SIZES)[0]?.count ?? 20;
  const { start, isPending } = useStartAttempt();
  const { locked } = useGuestLimits();
  const body = { source: "hard" as const, mode: "practice" as const, count };

  return (
    <li className="col-span-2 flex min-w-0 flex-col justify-center gap-2.5 rounded-3xl border border-line bg-white p-4 sm:p-5 xl:col-span-1">
      <button
        type="button"
        disabled={isPending}
        onClick={() => start(body)}
        className={cn(
          "btn-hover flex h-12 items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-sm font-extrabold text-white disabled:opacity-60",
          focusRing,
        )}
      >
        {locked(body) ? <LockIcon size={16} strokeWidth={2.4} /> : <PlayIcon size={16} />}
        {isPending ? t("common.starting") : t("hardPage.startCount", { count })}
      </button>
      <p className="m-0 text-center text-xs text-muted">{t("hardPage.startHint")}</p>
    </li>
  );
};

// Pastda: savollar ro'yxati (faqat kirganda va ro'yxat bo'sh bo'lmasa; xato/yuklanish yuqorida)
const ListArea = () => {
  const hasSession = useAuthStore((s) => s.hasSession);
  const query = useHardQuestionsQuery();
  if (!hasSession || query.isError) return null;
  if (query.isPending) return <Skeleton className="h-80 rounded-3xl" />;
  const items = query.data.items ?? [];
  if (query.data.total === 0 || items.length === 0) return null;
  return <HardList items={items} />;
};
