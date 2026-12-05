"use client";

import { useTranslation } from "react-i18next";
import { CheckIcon, XIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn, dayDiff } from "@/lib/helpers";
import { attemptHref } from "@/lib/routes";
import { Card, ErrorBox, Skeleton } from "../ui";
import { useRecentAttempts } from "../use-dashboard";
import { attemptLabel } from "../utils";
import { cardTitle, dayMonth } from "./shared";

// "bugun" · "kecha" · "23.11"
const dayLabel = (t: ReturnType<typeof useTranslation>["t"], iso: string) => {
  const d = dayDiff(iso);
  if (d === 0) return t("dash.todayShort");
  if (d === -1) return t("dash.yesterdayShort");
  return dayMonth(iso);
};

// Oxirgi natijalar: yakunlangan oxirgi 4 test. Kompyuter (01): ✓ o'tdi / ! o'tmadi, "3-xato" belgisi;
// telefon (M1): xatolar limiti — qizil ✗, "3-xato" ball o'rnida va foiz qizil belgida
export const RecentResults = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useRecentAttempts();
  if (isPending) return <Skeleton className="h-96" />;
  if (isError) return <ErrorBox text={t("dash.recentError")} onRetry={() => refetch()} />;
  const items = data.items.filter((a) => a.status === "finished" && a.source !== "group").slice(0, 4);

  return (
    <Card className="flex flex-col gap-2 lg:p-7">
      <h2 className={cardTitle}>{t("dash.recent")}</h2>
      {items.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {items.map((a) => {
            const limit = a.finishReason === "mistakes_limit";
            const limitText = t("dash.mistakesLimit", { count: (a.maxMistakes ?? 2) + 1 });
            const score = `${a.correctCount ?? 0}/${a.questionCount}`;
            const tone = a.passed ? "ok" : limit ? "limit" : "warn";
            return (
              <li key={a.id} className="border-b border-line">
                <Link href={attemptHref(a)} className="flex items-center gap-4 py-3.5 text-ink no-underline hover:bg-bg">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-10 flex-none items-center justify-center rounded-xl text-sm font-extrabold",
                      tone === "ok" && "bg-ok-bg text-ok-text",
                      tone === "warn" && "bg-warn-bg text-warn-text",
                      tone === "limit" && "bg-bad-bg text-bad-text lg:bg-warn-bg lg:text-warn-text",
                    )}
                  >
                    {tone === "ok" ? (
                      <CheckIcon size={18} strokeWidth={2.6} />
                    ) : tone === "limit" ? (
                      <>
                        <XIcon size={18} strokeWidth={2.6} className="lg:hidden" />
                        <span className="max-lg:hidden">!</span>
                      </>
                    ) : (
                      "!"
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="truncate text-sm font-bold lg:text-base">{attemptLabel(t, a)}</b>
                    {a.finishedAt && <span className="text-sm text-muted max-lg:hidden">{dayLabel(t, a.finishedAt)}</span>}
                  </span>
                  <span className="text-sm text-muted lg:text-sm">
                    {limit ? (
                      <>
                        <span className="lg:hidden">{limitText}</span>
                        <span className="max-lg:hidden">{score}</span>
                      </>
                    ) : (
                      score
                    )}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-sm font-bold",
                      tone === "ok" && "bg-ok-bg text-ok-text",
                      tone === "warn" && "bg-warn-bg text-warn-text",
                      tone === "limit" && "bg-bad-bg text-bad-text lg:bg-warn-bg lg:text-warn-text",
                    )}
                  >
                    {limit ? (
                      <>
                        <span className="lg:hidden">{a.percent ?? 0}%</span>
                        <span className="max-lg:hidden">{limitText}</span>
                      </>
                    ) : (
                      `${a.percent ?? 0}%`
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{t("profile.historyEmpty")}</p>
      )}
    </Card>
  );
};

/* ---------------- Telefon: to'q ko'k sarlavha ---------------- */
