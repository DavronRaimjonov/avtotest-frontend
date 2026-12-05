"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { Breadcrumbs } from "@/components/signs/breadcrumbs";
import { SettingsIcon } from "@/components/ui/icons";
import { EmptyState, QueryError, Skeleton, StateCard } from "@/components/ui/states";
import { useSignGroupsQuery, useSignsQuizQuery } from "@/hooks/useQuery";
import { ROUTES } from "@/lib/routes";
import { resolveGroup, type QuizAnswers, type QuizSettings } from "./helpers";
import { QuizPlay } from "./play";
import { QuizResult } from "./result";
import { QuizSetup } from "./setup";

type Phase = "setup" | "quiz" | "result";

// /signs/quiz — belgilar testi (mehmonga ham ochiq, hech narsa saqlanmaydi). Dizayn 39: chapda sozlamalar,
// o'ngda savollar (sahifa ochilganda test darhol boshlanadi); 40: natija + xato qilingan belgilar.
// ?group=<slug> — kategoriya oldindan tanlanadi. useSearchParams — Suspense ichida (sahifada)
export const SignsQuiz = () => {
  const group = useSearchParams().get("group") ?? "";
  // Boshqa ?group= bilan qayta kirilsa — sozlamalar boshidan
  return <SignsQuizView key={group} initialGroup={group} />;
};

const SignsQuizView = ({ initialGroup }: { initialGroup: string }) => {
  const { t } = useTranslation();
  // draft — formadagi qiymatlar, applied — joriy test shu sozlamalar bilan olingan ("Yangi test" da almashadi)
  const [draft, setDraft] = useState<QuizSettings>({ count: 20, type: "image", group: initialGroup });
  const [applied, setApplied] = useState<QuizSettings>(draft);
  const [phase, setPhase] = useState<Phase>("quiz");
  // Har "Yangi test" / "Qaytadan" da oshadi — yangi savollar to'plami
  const [seed, setSeed] = useState(1);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  // "Boshqa kategoriya" dan qaytilganda kategoriya tanlagichi fokuslanadi
  const [focusCategory, setFocusCategory] = useState(false);
  const groups = useSignGroupsQuery();
  const draftGroup = resolveGroup(draft.group, groups.data);
  const appliedGroup = resolveGroup(applied.group, groups.data);
  const quiz = useSignsQuizQuery({ ...applied, group: appliedGroup.group, seed }, phase !== "setup");

  const go = (next: Phase) => {
    setPhase(next);
    window.scrollTo({ top: 0 });
  };
  const start = (settings: QuizSettings) => {
    setApplied(settings);
    setSeed((s) => s + 1);
    setAnswers({});
    setFocusCategory(false);
    go("quiz");
  };
  const toSettings = () => {
    setFocusCategory(true);
    go("setup");
  };

  const breadcrumbs = (
    <Breadcrumbs items={[{ label: t("signs.title"), href: ROUTES.signs }, { label: t("signsQuiz.title") }]} />
  );

  if (phase === "result" && quiz.data) {
    return (
      <PageContainer>
        <div className="lg:hidden">{breadcrumbs}</div>
        <PageHeader title={t("signsQuiz.title")} subtitle={t("signsQuiz.resultSubtitle")} />
        <QuizResult
          items={quiz.data.items}
          answers={answers}
          groups={groups.data}
          onRetry={() => start(applied)}
          onOtherCategory={toSettings}
        />
      </PageContainer>
    );
  }

  const settingsHint = (
    <p className="m-0 flex items-center justify-center gap-2 text-[13px] font-semibold text-muted xl:hidden">
      <SettingsIcon size={16} />
      {t("signsQuiz.settingsBelow")}
    </p>
  );

  return (
    <PageContainer>
      {/* Dizayn 39/40 da yo'l ko'rsatkichi yo'q — faqat telefonda (orqaga qaytish uchun) */}
      <div className="lg:hidden">{breadcrumbs}</div>
      <PageHeader title={t("signsQuiz.title")} subtitle={t("signsQuiz.intro")} />

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] xl:gap-6 2xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        {/* Mobilda savollar birinchi, sozlamalar pastda */}
        <div className="order-last min-w-0 xl:sticky xl:top-6 xl:order-first">
          <QuizSetup
            settings={{ ...draft, group: draftGroup.group }}
            onChange={setDraft}
            onStart={() => start({ ...draft, group: draftGroup.group })}
            groups={groups.data}
            groupsPending={groups.isPending}
            groupMissing={draftGroup.missing}
            focusCategory={focusCategory}
          />
        </div>

        <div className="min-w-0">
          {phase === "setup" ? (
            <StateCard icon="🚦" title={t("signsQuiz.setupTitle")} text={t("signsQuiz.setupText")} action={settingsHint} />
          ) : quiz.isError ? (
            <QueryError error={quiz.error} onRetry={() => quiz.refetch()} notFoundTitle={t("signsQuiz.notFound")} />
          ) : quiz.isPending ? (
            <QuizSkeleton />
          ) : quiz.data.items.length === 0 ? (
            <EmptyState icon="🔎" title={t("signsQuiz.empty")} text={t("signsQuiz.emptyText")} action={settingsHint} />
          ) : (
            <QuizPlay
              key={seed}
              items={quiz.data.items}
              groups={groups.data}
              onFinish={(a) => {
                setAnswers(a);
                go("result");
              }}
            />
          )}
        </div>
      </div>
    </PageContainer>
  );
};

const QuizSkeleton = () => {
  const { t } = useTranslation();
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 lg:p-6">
      <span className="sr-only">{t("signsQuiz.loading")}</span>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-7 w-36 rounded-full" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: 20 }, (_, i) => (
          <Skeleton key={i} className="size-8 rounded-lg lg:size-9" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
        <Skeleton className="h-44 rounded-3xl sm:aspect-square sm:h-auto" />
        <div className="flex flex-col gap-2.5 lg:gap-3">
          <Skeleton className="h-7 w-48" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-14 rounded-2xl lg:h-16" />
          ))}
        </div>
      </div>
    </div>
  );
};
