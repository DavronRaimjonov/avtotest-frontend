"use client";

import { useTranslation } from "react-i18next";
import type { HardQuestions } from "@/@types";
import { ProgressBar } from "@/components/tests-hub/parts";
import { cn } from "@/lib/helpers";

// Dizayn 38, yuqori qator: "O'zlashtirildi 24 / 100" (to'q karta), "Xato qilingan 9", "Hali ishlanmagan 67"
export const HardProgress = ({ data }: { data: HardQuestions }) => {
  const { t } = useTranslation();
  const label = t("hard.progress", { mastered: data.mastered, total: data.total });
  const value = data.total > 0 ? (data.mastered / data.total) * 100 : 0;

  return (
    <>
      <li className="col-span-2 flex min-w-0 flex-col gap-3 rounded-3xl bg-navy p-4 text-white sm:p-5 xl:col-span-1">
        <span className="text-xs font-extrabold tracking-widest text-white/70 uppercase">
          {t("hard.status.mastered")}
        </span>
        <p className="m-0 flex items-baseline gap-2">
          <b className="text-2xl leading-none font-extrabold tabular-nums lg:text-[32px]">{data.mastered}</b>
          <span className="text-base font-bold text-white/70 tabular-nums">/ {data.total}</span>
        </p>
        <ProgressBar value={value} tone="bg-ok" label={label} className="mt-auto h-2 bg-white/15" />
      </li>
      <Stat label={t("hard.stats.wrong")} value={data.wrong} tone="text-bad-text" />
      <Stat label={t("hard.stats.new")} value={data.new} tone="text-ink" />
    </>
  );
};

const Stat = ({ label, value, tone }: { label: string; value: number; tone: string }) => (
  <li className="flex min-w-0 flex-col gap-2.5 rounded-3xl border border-line bg-white p-4 sm:p-5">
    <span className="text-[13px] font-semibold text-muted">{label}</span>
    <b className={cn("text-2xl leading-none font-extrabold tabular-nums lg:text-[28px]", tone)}>{value}</b>
  </li>
);
