"use client";

import { useTranslation } from "react-i18next";
import { BookIcon, ClockIcon, GridIcon, LockIcon, SheetIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useAccess } from "@/hooks/useAccess";
import { useGuestLimits } from "@/hooks/useGuestLimits";
import { useCheatSheetsQuery, useMetaQuery, useStatsQuery, useVariantsQuery } from "@/hooks/useQuery";
import { EXAM_DURATION_MIN, EXAM_QUESTION_COUNT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { DiceIcon } from "../icons";

// Tez havolalar. row — kompyuter (dizayn 01): 4 ta gorizontal plitka, Real imtihon ajratilgan (to'q ko'k), 4-si Mavzular;
// grid — telefon (M1) va mehmon: 2×2, 4-si Shpargalka
export const QuickTiles = ({ layout = "grid", className }: { layout?: "grid" | "row"; className?: string }) => {
  const { t } = useTranslation();
  const { has, isLoading } = useAccess();
  const { isGuest, limits } = useGuestLimits();
  const variants = useVariantsQuery(20);
  const { data: sheets } = useCheatSheetsQuery();
  const { data: meta } = useMetaQuery();
  const stats = useStatsQuery();
  const { start, isPending } = useStartAttempt();
  const sizes = meta?.testSizes?.map((x) => x.count) ?? [];
  const examLocked = isGuest || (!isLoading && !has("final_exam"));
  const row = layout === "row";
  const examCount = meta?.exam.questionCount ?? EXAM_QUESTION_COUNT;
  const examMin = meta?.exam.timeLimitMin ?? EXAM_DURATION_MIN;
  const weak = stats.data ? stats.data.topics.filter((x) => x.answered > 0 && x.correctRate < 70).length : null;

  const tileClass = cn(
    "lift flex rounded-3xl border p-5 text-left no-underline",
    row ? "items-center gap-4 lg:px-6" : "flex-col items-start gap-4",
  );
  const body = (icon: React.ReactNode, tone: string, title: string, sub: string, opts: { lock?: boolean; dark?: boolean } = {}) => (
    <>
      <span className={cn("ico flex size-14 flex-none items-center justify-center rounded-2xl", tone)}>{icon}</span>
      <span className="flex min-w-0 flex-col gap-1">
        <b className="flex items-center gap-1.5 text-base leading-tight font-bold">
          {title}
          {opts.lock && <LockIcon size={14} className={opts.dark ? "text-pale" : "text-subtle"} />}
        </b>
        <span className={cn("truncate text-sm", opts.dark ? "text-pale" : "text-muted")}>{sub}</span>
      </span>
    </>
  );
  const light = "border-line bg-white text-ink";

  return (
    <div className={cn("grid grid-cols-2 gap-4", row && "lg:gap-5 xl:grid-cols-4", className)}>
      <button
        type="button"
        disabled={isPending}
        onClick={() => start({ source: "exam", mode: "exam" })}
        className={cn(tileClass, row ? "border-navy bg-navy text-white" : light)}
      >
        {row
          ? body(<ClockIcon size={26} />, "bg-white/10 text-accent", t("shell.exam"), t("dash.examTile", { count: examCount, min: examMin }), {
              lock: examLocked,
              dark: true,
            })
          : body(<ClockIcon size={26} />, "bg-tint-yellow text-tint-yellow-fg", t("shell.exam"), t("dash.examTileShort", { count: examCount, min: examMin }), {
              lock: examLocked,
            })}
      </button>
      <Link href={ROUTES.variants} className={cn(tileClass, light)}>
        {body(
          <GridIcon size={26} />,
          "bg-tint-blue text-navy-2",
          t("common.variants"),
          isGuest
            ? t("dash.freeVariants", { count: limits.freeVariants })
            : variants.data
              ? row
                ? t("dash.variantsSolved", { solved: variants.data.solved, total: variants.data.total })
                : `${variants.data.solved} / ${variants.data.total}`
              : "…",
        )}
      </Link>
      <Link href={`${ROUTES.tests}#random-test`} className={cn(tileClass, light)}>
        {body(
          <DiceIcon size={26} />,
          "bg-soft text-navy",
          row ? t("dash.randomTest") : t("dash.random"),
          isGuest
            ? t("dash.randomGuest", { count: limits.maxTestSize })
            : !sizes.length
              ? "…"
              : row
                ? sizes.join(" · ")
                : t("dash.randomRange", { from: Math.min(...sizes), to: Math.max(...sizes) }),
        )}
      </Link>
      {row ? (
        <Link href={ROUTES.topics} className={cn(tileClass, light)}>
          {body(
            <BookIcon size={26} />,
            "bg-tint-green text-ok-text",
            t("shell.topics"),
            weak === null ? "…" : weak ? t("dash.weakCount", { count: weak }) : t("dash.weakNone"),
          )}
        </Link>
      ) : (
        <Link href={ROUTES.cheatSheets} className={cn(tileClass, light)}>
          {body(<SheetIcon size={26} />, "bg-tint-green text-ok-text", t("shell.cheatSheets"), sheets ? t("dash.cards", { count: sheets.length }) : "…")}
        </Link>
      )}
    </div>
  );
};

/* ---------------- Mavzular xaritasi ---------------- */
