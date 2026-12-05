"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TestLang } from "@/@types";
import { PageContainer } from "@/components/layout/page-header";
import { CheckList, focusRing, PlanTag, Segmented } from "@/components/tests-hub/parts";
import { ClockIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { useAccess } from "@/hooks/useAccess";
import { useLang } from "@/hooks/useLang";
import { useMetaQuery } from "@/hooks/useQuery";
import { EXAM_DURATION_MIN, EXAM_QUESTION_COUNT, PASS_PERCENT, TEST_LANGS } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { useStartAttempt } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";

// Til nomlari o'z yozuvida — ekran o'quvchilar uchun lang atributi
const HTML_LANG: Record<TestLang, string> = { uzb: "uz", uzc: "uz-Cyrl", ru: "ru", kk: "kk" };

// Real imtihon (dizayn 17): shartlar, test tili va "Imtihonni boshlash".
// Tarif bilan (final_exam): mehmonga "Kirish kerak", tarifsizga paywall — ikkalasi useStartAttempt ichida
export const ExamStart = () => {
  const { t } = useTranslation();
  const { lang: appLang } = useLang();
  // Test tili ilova tilidan alohida tanlanadi (faqat shu imtihon uchun)
  const [lang, setLang] = useState<TestLang>(appLang);
  const hasSession = useAuthStore((s) => s.hasSession);
  const { has, isLoading: accessLoading } = useAccess();
  const { data: meta } = useMetaQuery();
  const { start, isPending } = useStartAttempt();

  const exam = meta?.exam;
  const count = exam?.questionCount ?? EXAM_QUESTION_COUNT;
  const minutes = exam?.timeLimitMin ?? EXAM_DURATION_MIN;
  const mistakes = exam?.maxMistakes ?? 2;
  const pass = exam?.passPercent ?? PASS_PERCENT;
  const locked = !hasSession || (!accessLoading && !has("final_exam"));

  const stats = [
    { value: count, label: t("examPage.stats.questions") },
    { value: minutes, label: t("examPage.stats.minutes") },
    { value: mistakes, label: t("examPage.stats.mistakes") },
    { value: `${pass}%`, label: t("examPage.stats.pass") },
  ];

  return (
    // Dizayn 17: tepada til/avatar yo'q, karta sahifa markazida
    <PageContainer className="lg:min-h-dvh lg:justify-center">
      <section
        aria-labelledby="exam-title"
        className="mx-auto flex w-full max-w-180 min-w-0 flex-col gap-5 rounded-3xl border border-line bg-white p-4 sm:p-8 lg:gap-6"
      >
        <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-5">
          <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-tint-yellow text-tint-yellow-fg sm:size-16">
            <ClockIcon size={26} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h1 id="exam-title" className="m-0 text-xl leading-tight font-extrabold tracking-tight text-ink lg:text-2xl">
              {t("examPage.title")}
            </h1>
            <p className="m-0 text-sm text-muted">{t("examPage.subtitle")}</p>
          </div>
          {hasSession && locked && <PlanTag plan="Standart+" />}
        </div>

        <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex min-w-0 flex-col-reverse items-center gap-0.5 rounded-2xl bg-bg px-2 py-4 text-center">
              <dt className="text-xs text-muted sm:text-[13px]">{s.label}</dt>
              <dd className="m-0 text-2xl leading-tight font-extrabold text-ink tabular-nums lg:text-[28px]">{s.value}</dd>
            </div>
          ))}
        </dl>

        <CheckList
          items={[
            t("examPage.rules.instant"),
            t("examPage.rules.limit", { count: mistakes + 1 }),
            t("examPage.rules.time"),
            t("examPage.rules.explanations"),
          ]}
        />

        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-bold text-muted">
            {t("examPage.lang")}
          </span>
          <Segmented
            label={t("examPage.lang")}
            value={lang}
            onChange={setLang}
            className="grid grid-cols-2 sm:flex"
            itemClassName="min-h-10"
            options={TEST_LANGS.map((l) => ({ value: l.value, label: <span lang={HTML_LANG[l.value]}>{l.label}</span> }))}
          />
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={() => start({ source: "exam", mode: "exam", lang })}
            className={cn(
              "btn-hover flex h-12 items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-sm font-extrabold text-white disabled:opacity-60",
              focusRing,
            )}
          >
            {locked ? <LockIcon size={16} strokeWidth={2.4} /> : <PlayIcon size={16} />}
            {isPending ? t("common.starting") : t("examPage.start")}
          </button>
          {locked && (
            <p className="m-0 text-center text-[13px] text-muted">
              {hasSession ? t("examPage.lockedPaid") : t("examPage.lockedGuest")}
            </p>
          )}
        </div>
      </section>
    </PageContainer>
  );
};
