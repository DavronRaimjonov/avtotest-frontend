"use client";

import { useTranslation } from "react-i18next";
import type { Variant } from "@/@types";
import { LockIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";
import { focusRing } from "@/components/tests-hub/parts";
import { type Unfinished, type VariantState, variantState } from "../utils";

const BOX: Record<VariantState, string> = {
  passed: "border-ok bg-ok-bg",
  failed: "border-warn bg-warn-bg",
  unfinished: "border-accent bg-tint-yellow",
  new: "border-line bg-white",
  locked: "border-line bg-soft text-subtle",
};

const SUB: Record<VariantState, string> = {
  passed: "text-ok-text",
  failed: "text-warn-text",
  unfinished: "text-tint-yellow-fg",
  new: "text-subtle",
  locked: "text-tint-yellow-fg",
};

export const GRID = "grid grid-cols-4 gap-2 min-[400px]:grid-cols-5 sm:grid-cols-6 sm:gap-2.5 md:grid-cols-8 lg:gap-3 xl:grid-cols-12";

type Props = {
  variants: Variant[];
  unfinished: Map<number, Unfinished>;
  selectedId?: number;
  onSelect: (v: Variant) => void;
};

// Variantlar setkasi (dizayn 03): raqam + holat. Mehmonga yopiqlari xira va qulf bilan (dizayn 29)
export const VariantGrid = ({ variants, unfinished, selectedId, onSelect }: Props) => {
  const { t } = useTranslation();

  return (
    <ul className={cn("m-0 list-none p-0", GRID)}>
      {variants.map((v) => {
        const open = unfinished.get(v.id);
        const state = variantState(v, open);
        const selected = v.id === selectedId;
        const answered = open?.answeredCount ?? null;
        const sub =
          state === "passed" || state === "failed"
            ? `${v.result?.lastPercent ?? 0}%`
            : state === "unfinished"
              ? answered != null
                ? `${answered}/${v.questionCount}`
                : t("variantsPage.state.unfinished")
              : state === "new"
                ? t("variantsPage.state.new")
                : null;
        return (
          <li key={v.id}>
            <button
              type="button"
              aria-pressed={selected}
              aria-label={`${t("variantsPage.variant", { number: v.number })} — ${t(`variantsPage.stateLabel.${state}`)}`}
              onClick={() => onSelect(v)}
              className={cn(
                "flex h-16 w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl border text-ink transition-transform hover:-translate-y-0.5 lg:h-18",
                focusRing,
                BOX[state],
                selected && "border-2 border-navy",
              )}
            >
              <span className={cn("text-lg leading-tight font-extrabold", state === "locked" && "text-subtle")}>{v.number}</span>
              {state === "locked" ? (
                <LockIcon size={13} strokeWidth={2.6} className={SUB.locked} />
              ) : (
                <span className={cn("max-w-full truncate px-1 text-xs font-semibold", SUB[state])}>{sub}</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export const VariantGridSkeleton = () => (
  <div className={GRID} aria-hidden="true">
    {Array.from({ length: 36 }, (_, i) => (
      <span key={i} className="h-16 animate-pulse rounded-2xl bg-soft lg:h-18" />
    ))}
  </div>
);

export const VariantLegend = ({ passPercent }: { passPercent: number }) => {
  const { t } = useTranslation();
  const items = [
    { box: "border-ok bg-ok-bg", label: t("variantsPage.legend.passed", { pass: passPercent }) },
    { box: "border-warn bg-warn-bg", label: t("variantsPage.legend.failed", { pass: passPercent }) },
    { box: "border-accent bg-tint-yellow", label: t("variantsPage.legend.unfinished") },
    { box: "border-line bg-white", label: t("variantsPage.legend.new") },
  ];
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-[13px] font-semibold text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span className={cn("size-3.5 flex-none rounded-md border", i.box)} aria-hidden="true" />
          {i.label}
        </li>
      ))}
    </ul>
  );
};
