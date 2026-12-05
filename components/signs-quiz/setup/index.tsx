"use client";

import { useEffect, useId } from "react";
import { useTranslation } from "react-i18next";
import type { SignGroup } from "@/@types";
import { InfoIcon, PlayIcon } from "@/components/ui/icons";
import { Select, type SelectOption } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/helpers";
import { QUIZ_COUNTS, QUIZ_TYPES, type QuizSettings } from "../helpers";

type Props = {
  settings: QuizSettings;
  onChange: (settings: QuizSettings) => void;
  onStart: () => void;
  groups: SignGroup[] | undefined;
  groupsPending: boolean;
  // ?group= dagi kategoriya ro'yxatda yo'q — "barcha belgilar" tanlandi
  groupMissing: boolean;
  // "Boshqa kategoriya" bosilgan — kategoriya tanlagichiga fokus
  focusCategory?: boolean;
};

const label = "m-0 mb-2 p-0 text-[13px] font-bold text-muted";
const focusRing = "has-focus-visible:ring-2 has-focus-visible:ring-navy-2 has-focus-visible:ring-offset-2";

// "Test sozlamalari" paneli: savollar soni (10/20/30), turi, kategoriya va "Yangi test"
export const QuizSetup = ({ settings, onChange, onStart, groups, groupsPending, groupMissing, focusCategory }: Props) => {
  const { t } = useTranslation();
  const categoryId = useId();
  const typeHintId = useId();
  const total = groups?.reduce((sum, g) => sum + g.signCount, 0) ?? 0;
  const groupOptions: SelectOption<string>[] = [
    { value: "", label: total ? t("signsQuiz.groupOption", { name: t("signsQuiz.allGroups"), count: total }) : t("signsQuiz.allGroups") },
    ...(groups ?? []).map((g) => ({ value: g.slug, label: t("signsQuiz.groupOption", { name: g.name, count: g.signCount }) })),
  ];

  useEffect(() => {
    if (!focusCategory || groupsPending) return;
    const el = document.getElementById(categoryId);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusCategory, groupsPending, categoryId]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onStart();
      }}
      aria-labelledby={`${categoryId}-title`}
      className="flex min-w-0 flex-col gap-4 rounded-3xl border border-line bg-white p-4 lg:p-6"
    >
      <h2 id={`${categoryId}-title`} className="m-0 text-base font-extrabold text-ink lg:text-lg">
        {t("signsQuiz.settingsTitle")}
      </h2>

      <fieldset className="m-0 border-0 p-0">
        <legend className={label}>{t("signsQuiz.count")}</legend>
        <div className="inline-flex gap-1 rounded-2xl border border-line bg-white p-1">
          {QUIZ_COUNTS.map((n) => (
            <label
              key={n}
              className={cn(
                "flex h-10 min-w-14 cursor-pointer items-center justify-center rounded-xl px-3.5 text-sm font-extrabold text-ink tabular-nums transition-colors hover:bg-bg has-checked:bg-navy has-checked:text-white",
                focusRing,
              )}
            >
              <input
                type="radio"
                name="count"
                value={n}
                checked={settings.count === n}
                onChange={() => onChange({ ...settings, count: n })}
                className="sr-only"
              />
              {n}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 border-0 p-0" aria-describedby={typeHintId}>
        <legend className={label}>{t("signsQuiz.typeLabel")}</legend>
        <div className="flex flex-col gap-2">
          {QUIZ_TYPES.map((type) => (
            <label
              key={type}
              className={cn(
                "flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-bold text-ink transition-colors hover:border-pale",
                "has-checked:border-2 has-checked:border-navy has-checked:px-3.75",
                focusRing,
              )}
            >
              <input
                type="radio"
                name="type"
                value={type}
                checked={settings.type === type}
                onChange={() => onChange({ ...settings, type })}
                className="sr-only"
              />
              {t(`signsQuiz.type.${type}`)}
            </label>
          ))}
        </div>
        <p id={typeHintId} className="m-0 mt-2 text-xs leading-snug text-muted">
          {t(`signsQuiz.typeHint.${settings.type}`)}
        </p>
      </fieldset>

      <div className="flex flex-col">
        <label htmlFor={categoryId} className={label}>
          {t("signsQuiz.category")}
        </label>
        {groupsPending ? (
          <Skeleton className="h-11 w-full rounded-full" />
        ) : (
          <Select
            id={categoryId}
            value={settings.group}
            options={groupOptions}
            onChange={(group) => onChange({ ...settings, group })}
            align="left"
            className="w-full"
          />
        )}
        {groupMissing && (
          <p role="status" className="m-0 mt-2 flex items-center gap-2 text-[13px] font-semibold text-warn-text">
            <InfoIcon size={16} className="flex-none" />
            {t("signsQuiz.groupMissing")}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <button
          type="submit"
          className="btn-hover flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          <PlayIcon size={16} />
          {t("signsQuiz.newTest")}
        </button>
        <p className="m-0 text-xs text-muted">{t("signsQuiz.freeNote")}</p>
      </div>
    </form>
  );
};
