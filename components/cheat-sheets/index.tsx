"use client";

import { useTranslation } from "react-i18next";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { Link } from "@/components/ui/link";
import { EmptyState, QueryError, Skeleton } from "@/components/ui/states";
import { useCheatSheetsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { CheatSheetIcon, toneOf } from "./icons";

// /cheat-sheets — kartochkalar: rangli ikonka, nomi, tavsifi va ma'lumotlar soni. Login va tarif shart emas
export const CheatSheets = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, error, refetch } = useCheatSheetsQuery();

  return (
    <PageContainer>
      <PageHeader title={t("cheatSheets.title")} subtitle={t("cheatSheets.subtitle")} />

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : !isPending && data.length === 0 ? (
        <EmptyState icon="📄" title={t("cheatPage.emptyTitle")} />
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          {isPending
            ? Array.from({ length: 9 }, (_, i) => (
                <li key={i}>
                  <Skeleton className="h-24 rounded-3xl lg:h-28" />
                </li>
              ))
            : data.map((card) => (
                <li key={card.id}>
                  <Link
                    href={ROUTES.cheatSheet(card.slug)}
                    className="lift flex h-full min-w-0 items-center gap-3.5 rounded-3xl border border-line bg-white p-4 text-ink no-underline lg:p-5"
                  >
                    <span
                      className={cn(
                        "ico flex size-12 flex-none items-center justify-center rounded-2xl lg:size-13",
                        toneOf(card.color),
                      )}
                    >
                      <CheatSheetIcon name={card.icon} size={22} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <b className="text-[15px] leading-snug wrap-break-word sm:text-base">{card.title}</b>
                      <span className="line-clamp-2 text-[13px] leading-snug text-muted sm:text-sm">{card.subtitle}</span>
                    </span>
                    <span
                      className="flex h-7 min-w-7 flex-none items-center justify-center rounded-full bg-bg px-2 text-xs font-extrabold text-ink tabular-nums"
                      aria-label={t("cheatSheets.count", { count: card.itemCount })}
                    >
                      {card.itemCount}
                    </span>
                  </Link>
                </li>
              ))}
        </ul>
      )}
    </PageContainer>
  );
};
