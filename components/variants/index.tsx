"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Variant, VariantList } from "@/@types";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { ErrorBox, focusRing, ProgressBar, Segmented } from "@/components/tests-hub/parts";
import { useMetaQuery, useVariantsQuery } from "@/hooks/useQuery";
import { useRouter } from "@/hooks/useRouter";
import { PASS_PERCENT, VARIANT_SIZES } from "@/lib/constants";
import { cn, percent } from "@/lib/helpers";
import { QUERY_KEYS } from "@/lib/query-keys";
import { ROUTES } from "@/lib/routes";
import { getAttempts } from "@/request/attempt";
import { useAuthStore } from "@/store/auth.store";
import { useExamStore } from "@/store/exam.store";
import { requireLogin } from "@/store/login-required.store";
import { useStartAttempt } from "@/request/mutation";
import { FILTERS, type Filter, matchesFilter, answeredOf, type Unfinished } from "./utils";
import { VariantGrid, VariantGridSkeleton, VariantLegend } from "./variant-grid";
import { VariantPanel } from "./variant-panel";

// Eski backend (variant.inProgress maydoni yo'q): tugallanmagan variantlar oxirgi 100 ta testdan olinadi.
// Bosh panel bilan bir xil kesh
const RECENT = { page: 1, limit: 100 } as const;

// Backend inProgress maydonini bermasa (undefined) — /attempts ga tayaniladi
const needsFallback = (list?: VariantList) => !!list && list.items.some((v) => v.inProgress === undefined);

// Variantlar (dizayn 03, mehmon — 29): o'lcham (20 / 10), filtrlar, umumiy progress, setka va pastki panel
export const Variants = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const { size, setSize, selectedVariantId, setSelectedVariantId, mode } = useExamStore();
  const { data, isPending, isError, refetch } = useVariantsQuery(size);
  const { data: meta } = useMetaQuery();
  const router = useRouter();
  const fallback = useQuery({
    queryKey: QUERY_KEYS.attempts(RECENT),
    queryFn: () => getAttempts(RECENT),
    enabled: hasSession && needsFallback(data),
  });
  const { start } = useStartAttempt();
  const [filter, setFilter] = useState<Filter>("all");

  // variant id → tugallanmagan test: GET /variants → inProgress, bo'lmasa eng oxirgi /attempts dagisi
  const unfinished = useMemo(() => {
    const map = new Map<number, Unfinished>();
    for (const v of data?.items ?? []) {
      if (v.inProgress) map.set(v.id, { attemptId: v.inProgress.attemptId, answeredCount: v.inProgress.answeredCount });
    }
    if (needsFallback(data)) {
      for (const a of fallback.data?.items ?? []) {
        if (a.status === "in_progress" && a.source === "variant" && a.variant && !map.has(a.variant.id)) {
          map.set(a.variant.id, { attemptId: a.id, answeredCount: answeredOf(a) });
        }
      }
    }
    return map;
  }, [data, fallback.data]);

  const passPercent = data?.passPercent ?? PASS_PERCENT;
  const total = data?.total ?? 0;
  const solved = data?.solved ?? 0;
  const passedCount = data?.passed ?? data?.items.filter((v) => v.result?.passed).length ?? 0;
  const inProgressCount = data?.inProgress ?? unfinished.size;
  const newCount = data?.items.filter((v) => !v.result && !unfinished.has(v.id)).length ?? 0;
  const firstOpen = data?.items.find((v) => unfinished.has(v.id));
  const firstOpenAnswered = firstOpen ? unfinished.get(firstOpen.id)?.answeredCount : null;
  const items = data?.items.filter((v) => matchesFilter(v, filter)) ?? [];
  // Tanlanmagan bo'lsa (yoki boshqa o'lchamga o'tilgan bo'lsa): tugallanmagan, keyin birinchi yechilmagan ochiq variant
  const selected =
    data?.items.find((v) => v.id === selectedVariantId) ??
    data?.items.find((v) => unfinished.has(v.id)) ??
    data?.items.find((v) => !v.result && !v.requiresLogin) ??
    data?.items[0];

  const onSelect = (v: Variant) => {
    setSelectedVariantId(v.id);
    // Tugallanmagan variant (sariq "8/20") — o'sha test davom ettiriladi
    const open = unfinished.get(v.id);
    if (open && !v.requiresLogin) {
      router.push(ROUTES.test(open.attemptId));
      return;
    }
    // Mehmonga yopiq variant: "Kirish kerak", kirgach shu variant boshlanadi
    if (v.requiresLogin) {
      requireLogin("variant", () => start({ source: "variant", variantId: v.id, mode }));
    }
  };

  const sizeCount = (s: number) => (s === size && data ? data.total : meta?.variantsBySize?.[String(s)]);

  return (
    <PageContainer>
      <PageHeader
        title={t("variantsPage.title")}
        subtitle={
          hasSession
            ? t("variantsPage.subtitle")
            : t("variantsPage.guestSubtitle", { count: meta?.guestLimits?.freeVariants ?? 3 })
        }
      />

      {/* Kirganda: o'tilgan / past / tugallanmagan / yangi (dizayn 03) */}
      {hasSession && data && (
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4 lg:gap-4">
          <StatCard label={t("variantsPage.stats.passed")} value={passedCount} hint={t("variantsPage.stats.passedHint", { pass: passPercent })} tone="text-ok-text" />
          <StatCard
            label={t("variantsPage.filters.failed", { pass: passPercent })}
            value={Math.max(0, solved - passedCount)}
            hint={t("variantsPage.stats.failedHint")}
            tone="text-warn-text"
          />
          <StatCard
            label={t("variantsPage.inProgress")}
            value={inProgressCount}
            hint={
              firstOpen
                ? firstOpenAnswered != null
                  ? t("variantsPage.stats.inProgressHint", {
                      number: firstOpen.number,
                      answered: firstOpenAnswered,
                      count: firstOpen.questionCount,
                    })
                  : t("variantsPage.variant", { number: firstOpen.number })
                : undefined
            }
            tone="text-tint-yellow-fg"
          />
          <StatCard label={t("variantsPage.stats.new")} value={newCount} hint={t("variantsPage.stats.newHint", { total })} tone="text-ink" />
        </ul>
      )}

      <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:flex-wrap xl:items-center">
        <Segmented
          label={t("variantsPage.size")}
          value={size}
          onChange={(s) => {
            setSize(s);
            setFilter("all");
          }}
          className="border border-line bg-white sm:self-start xl:self-auto"
          itemClassName="min-h-10 px-4"
          options={VARIANT_SIZES.map((s) => {
            const n = sizeCount(s);
            return { value: s, label: n != null ? t("variantsPage.sizeCount", { size: s, count: n }) : t("variantsPage.sizeOnly", { size: s }) };
          })}
        />

        {/* Mehmonda natija yo'q — filtrlar va progress kirganlarga */}
        {hasSession && (
          <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t("variantsPage.filter")}>
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "h-10 flex-none rounded-2xl border px-4 text-sm font-bold whitespace-nowrap transition-colors",
                  focusRing,
                  filter === f ? "border-tint-blue bg-tint-blue text-navy-2" : "border-line bg-white text-ink hover:border-navy",
                )}
              >
                {t(`variantsPage.filters.${f}`, { pass: passPercent })}
              </button>
            ))}
          </div>
        )}

        {hasSession && data && (
          <div className="flex min-w-0 items-center gap-3 sm:max-w-80 xl:ml-auto xl:w-64">
            <span className="text-[13px] font-semibold whitespace-nowrap text-muted">
              {t("variantsPage.overall", { solved, total })}
            </span>
            <ProgressBar value={percent(solved, total)} tone="bg-ok" label={t("variantsPage.progress")} />
          </div>
        )}
      </div>

      {isError && !data ? (
        <ErrorBox text={t("variantsPage.loadError")} onRetry={() => refetch()} />
      ) : isPending ? (
        <VariantGridSkeleton />
      ) : items.length === 0 ? (
        <p className="m-0 rounded-3xl border border-dashed border-line bg-white p-6 text-center text-sm text-muted">
          {t("variantsPage.empty")}
        </p>
      ) : (
        <VariantGrid variants={items} unfinished={unfinished} selectedId={selected?.id} onSelect={onSelect} />
      )}

      {data && <VariantLegend passPercent={passPercent} />}

      {data && data.items.length > 0 && (
        <VariantPanel
          variant={selected}
          unfinished={selected ? unfinished.get(selected.id) : undefined}
          passPercent={passPercent}
        />
      )}
    </PageContainer>
  );
};

const StatCard = ({ label, value, hint, tone }: { label: string; value: number; hint?: string; tone: string }) => (
  <li className="flex min-w-0 flex-col gap-1.5 rounded-3xl border border-line bg-white p-4 sm:p-5">
    <span className="text-[13px] font-semibold text-muted">{label}</span>
    <span className="flex flex-wrap items-baseline gap-x-2">
      <b className={cn("text-2xl leading-none font-extrabold tabular-nums lg:text-[28px]", tone)}>{value}</b>
      {hint && <span className="min-w-0 text-xs text-muted">{hint}</span>}
    </span>
  </li>
);
