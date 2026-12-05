"use client";

import { useTranslation } from "react-i18next";
import type { Variant } from "@/@types";
import { ClockIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { TargetIcon } from "@/components/tests-hub/icons";
import { Link } from "@/components/ui/link";
import { focusRing, Segmented } from "@/components/tests-hub/parts";
import { EXAM_MODES, PASS_PERCENT } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { useExamStore } from "@/store/exam.store";
import { maxMistakesOf, type Unfinished } from "../utils";

type Props = {
  variant?: Variant;
  // shu variant bo'yicha tugallanmagan test (bo'lsa — "Davom ettirish")
  unfinished?: Unfinished;
  passPercent?: number;
};

const btn = cn(
  "btn-hover flex h-12 flex-none items-center justify-center gap-2 rounded-2xl bg-navy px-6 text-sm font-extrabold whitespace-nowrap text-white no-underline disabled:opacity-60",
  focusRing,
);

// Pastki panel (dizayn 03): tanlangan variant, Mashq / Imtihon rejimi va "Boshlash".
// Mehmonga yopiq variantda (requiresLogin) "Kirish kerak" oynasi, kirgach test o'zi boshlanadi (useStartAttempt)
export const VariantPanel = ({ variant, unfinished, passPercent = PASS_PERCENT }: Props) => {
  const { t } = useTranslation();
  const { mode, setMode } = useExamStore();
  const { start, isPending } = useStartAttempt();

  const count = variant?.questionCount ?? 20;
  const minutes = variant ? Math.round(variant.timeLimitSec / 60) : 25;
  const answered = unfinished?.answeredCount ?? null;
  const status = !variant
    ? null
    : variant.requiresLogin
      ? t("variantsPage.stateLabel.locked")
      : unfinished
        ? answered != null
          ? t("variantsPage.panel.unfinished", { answered, count })
          : t("variantsPage.stateLabel.unfinished")
        : variant.result
          ? t("variantsPage.panel.lastResult", { percent: variant.result.lastPercent })
          : t("variantsPage.stateLabel.new");

  return (
    <section
      aria-label={t("variantsPage.panel.label")}
      className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-3 rounded-3xl border border-line bg-white p-4 shadow-card sm:p-5 lg:bottom-6 lg:gap-4 xl:flex-row xl:items-center xl:gap-6"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-navy text-xl font-extrabold text-accent lg:size-16 lg:text-2xl">
          {variant?.number ?? "—"}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <b className="text-base leading-tight text-ink lg:text-lg">
            {variant ? t("variantsPage.variant", { number: variant.number }) : t("variantsPage.panel.choose")}
          </b>
          {variant && (
            <span className="text-[13px] leading-snug text-muted lg:text-sm">
              {t("variantsPage.panel.meta", {
                status,
                count,
                minutes,
                mistakes: maxMistakesOf(count, passPercent),
              })}
            </span>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
        {!unfinished && (
          <Segmented
            label={t("testsHub.mode")}
            value={mode}
            onChange={setMode}
            className="sm:flex-1 xl:flex-none"
            itemClassName="min-h-10 px-3 sm:px-4"
            options={EXAM_MODES.map((m) => ({
              value: m,
              label: (
                <>
                  {m === "practice" ? <TargetIcon size={16} /> : <ClockIcon size={16} />}
                  <span className="sm:hidden">{t(`testsHub.modes.${m}`)}</span>
                  <span className="max-sm:hidden">{t(`mode.${m}.title`)}</span>
                </>
              ),
            }))}
          />
        )}
        {unfinished ? (
          <Link href={ROUTES.test(unfinished.attemptId)} className={btn}>
            <PlayIcon size={16} />
            {t("variantsPage.panel.continue")}
          </Link>
        ) : (
          <button
            type="button"
            disabled={!variant || isPending}
            onClick={() =>
              variant && start({ source: "variant", variantId: variant.id, mode }, { requiresLogin: variant.requiresLogin })
            }
            className={btn}
          >
            {variant?.requiresLogin ? <LockIcon size={16} strokeWidth={2.4} /> : <PlayIcon size={16} />}
            {isPending ? t("common.starting") : t("testsHub.start")}
          </button>
        )}
      </div>
    </section>
  );
};
