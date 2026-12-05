"use client";

import { useTranslation } from "react-i18next";
import { Radar } from "@/components/stats-page/radar";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useStatsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { TargetIcon } from "../icons";
import { Card, ErrorBox, Skeleton } from "../ui";
import { cardTitle } from "./shared";

// Mavzular xaritasi (GET /me/stats topics): radar (8 tagacha mavzu) + kompyuterda "Eng sust" (3 ta, "Mashq") va
// "Eng kuchli" (≥80%, 2 ta). Telefonda — faqat radar (M1)
export const TopicMap = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useStatsQuery();
  const { start, isPending: starting } = useStartAttempt();
  if (isPending) return <Skeleton className="h-100" />;
  if (isError) return <ErrorBox text={t("profile.statsError")} onRetry={() => refetch()} />;

  const answered = data.topics.filter((x) => x.answered > 0);
  // Radar: eng ko'p ishlangan 8 ta mavzu, asl tartibda
  const top = new Set([...answered].sort((a, b) => b.answered - a.answered).slice(0, 8).map((x) => x.id));
  const radar = answered.filter((x) => top.has(x.id));
  const weakest = [...answered].sort((a, b) => a.correctRate - b.correctRate).filter((x) => x.correctRate < 80).slice(0, 3);
  const strongest = [...answered].sort((a, b) => b.correctRate - a.correctRate).filter((x) => x.correctRate >= 80).slice(0, 2);
  const label = "m-0 text-sm font-bold tracking-wider text-muted uppercase";

  return (
    <Card className="flex flex-col gap-4 lg:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className={cardTitle}>{t("dash.topicMap")}</h2>
        <Link href={ROUTES.topics} className="flex items-center gap-1 text-sm font-semibold text-navy-2 no-underline hover:underline">
          {t("dash.all")} <ArrowRightIcon size={14} className="max-lg:hidden" />
        </Link>
      </div>
      {!answered.length ? (
        <p className="m-0 text-sm text-muted">{t("dash.topicsEmpty")}</p>
      ) : (
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex justify-center">
            {radar.length >= 3 ? <Radar topics={radar} /> : <p className="m-0 text-sm text-muted">{t("dash.topicMapFew")}</p>}
          </div>
          <div className="flex flex-col gap-3 max-lg:hidden">
            {weakest.length > 0 && (
              <>
                <h3 className={label}>{t("dash.weakest")}</h3>
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {weakest.map((x) => (
                    <li key={x.id} className="flex items-center gap-3 rounded-2xl bg-bad-bg/70 py-2.5 pr-2.5 pl-4">
                      <span className="min-w-0 flex-1 text-sm leading-snug font-semibold">{x.name}</span>
                      <b className="text-base font-bold text-bad-text">{x.correctRate}%</b>
                      <button
                        type="button"
                        disabled={starting}
                        onClick={() => start({ source: "topic", mode: "practice", topicId: x.id })}
                        className="flex h-10 flex-none items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-sm font-bold text-ink hover:border-navy disabled:opacity-60"
                      >
                        <TargetIcon size={16} />
                        {t("dash.practice")}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {strongest.length > 0 && (
              <>
                <h3 className={cn(label, weakest.length > 0 && "pt-2")}>{t("dash.strongest")}</h3>
                <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
                  {strongest.map((x) => (
                    <li key={x.id} className="rounded-full bg-ok-bg px-3.5 py-1.5 text-sm font-bold text-ok-text">
                      {x.name} {x.correctRate}%
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
};

/* ---------------- Oxirgi natijalar ---------------- */
