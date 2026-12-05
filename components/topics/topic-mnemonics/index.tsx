"use client";

import { useTranslation } from "react-i18next";
import type { Topic } from "@/@types";
import { ChevronRightIcon, BulbIcon, RetryIcon } from "@/components/ui/icons";
import { focusRing, PlanTag } from "@/components/tests-hub/parts";
import { usePlansQuery, useTopicMnemonicsQuery } from "@/hooks/useQuery";
import { cn, getErrorCode } from "@/lib/helpers";
import { useAuthStore } from "@/store/auth.store";
import { requireLogin } from "@/store/login-required.store";
import { usePaywallStore } from "@/store/paywall.store";

// "Eslab qolish uchun" kartochkalari (dizayn 10, API-app.md 2.6.3) — Max tarifi.
// Mehmonga so'rov yuborilmaydi: Topic.mnemonicCount bo'yicha qulf karta, tugma "Kirish kerak" oynasini ochadi
export const TopicMnemonics = ({ topic }: { topic: Topic }) => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  const hasAny = (topic.mnemonicCount ?? 0) > 0;
  const query = useTopicMnemonicsQuery(topic.id, hasAny);
  const { data: plans } = usePlansQuery();

  if (!hasAny) return null;
  // Mavzu topilmadi / nofaol — blok chiqmaydi
  if (query.isError && getErrorCode(query.error) === "NOT_FOUND") return null;

  const loading = hasSession && query.isPending;
  const count = query.data?.count ?? topic.mnemonicCount ?? 0;
  const items = query.data && !query.data.locked ? query.data.items : [];
  const locked = !loading && items.length === 0 && !query.isError;
  // Mnemonika beradigan tariflarning hammasi hali "Tez kunda"
  const maxPlans = plans?.items.filter((p) => p.features.includes("mnemonics")) ?? [];
  const comingSoon = maxPlans.length > 0 && maxPlans.every((p) => p.comingSoon);

  if (!count) return null;

  const unlock = () => (hasSession ? openPaywall("mnemonics") : requireLogin("source"));

  return (
    <section
      aria-labelledby="topic-mnemonics-title"
      className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        <span className="flex size-10 flex-none items-center justify-center rounded-2xl bg-tint-yellow text-tint-yellow-fg">
          <BulbIcon size={20} />
        </span>
        <h2 id="topic-mnemonics-title" className="m-0 min-w-0 flex-1 text-base font-extrabold text-ink sm:text-lg">
          {t("mnemonic.topicCount", { n: count })}
        </h2>
        {locked && (
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <PlanTag plan="Max" tone="dark" />
            <button
              type="button"
              onClick={unlock}
              className={cn(
                "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-navy px-4 py-2 text-center text-sm font-extrabold text-white hover:bg-navy-2 sm:flex-none",
                focusRing,
              )}
            >
              {hasSession ? t("mnemonic.unlock") : t("topicsPage.loginToUnlock")}
              <ChevronRightIcon size={16} />
            </button>
          </div>
        )}
      </div>

      {query.isError && hasSession ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-bad-text">
          {t("topicsPage.mnemonicsError")}
          <button
            type="button"
            onClick={() => query.refetch()}
            className={cn("flex h-10 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white", focusRing)}
          >
            <RetryIcon size={16} />
            {t("common.retry")}
          </button>
        </div>
      ) : items.length > 0 ? (
        <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((text, i) => (
            <li key={i} className="flex min-w-0 gap-3 rounded-2xl bg-[#FFFBEB] p-4 text-sm leading-relaxed break-words text-slate">
              <b className="text-tint-yellow-fg">{i + 1}</b>
              {text}
            </li>
          ))}
        </ol>
      ) : (
        // Haqiqiy matn kelmaydi — xira "skelet" kartochkalar (yuklanayotganda ham shunday)
        <ul
          className={cn("m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4", loading && "animate-pulse")}
          aria-hidden="true"
        >
          {Array.from({ length: Math.min(count, 4) }, (_, i) => (
            <li key={i} className="flex flex-col gap-3 rounded-2xl bg-bg p-4 blur-[1px]">
              <span className="h-3 w-11/12 rounded-full bg-soft" />
              <span className="h-3 w-2/3 rounded-full bg-soft" />
              <span className="h-3 w-1/2 rounded-full bg-soft" />
            </li>
          ))}
        </ul>
      )}

      <p className="m-0 text-[13px] text-muted">
        {t("topicsPage.mnemonicsNote")}
        {locked && comingSoon && ` ${t("topicsPage.maxSoon")}`}
      </p>
    </section>
  );
};
