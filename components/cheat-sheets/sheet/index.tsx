"use client";

import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import type { CheatSheetRef } from "@/@types";
import { PageContainer } from "@/components/layout/page-header";
import { Breadcrumbs } from "@/components/signs/breadcrumbs";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { QueryError, Skeleton } from "@/components/ui/states";
import { useCheatSheetQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { CheatSheetIcon, toneOf } from "../icons";

// /cheat-sheets/<slug> — yo'l, ikonka + sarlavha + tavsif, o'ngda oldingi / keyingi kartochka.
// Bo'limlar: kulrang sarlavha qatori, qatorlarda chapda katta yashil value (+ kichik unit), vertikal chiziq, o'ngda izoh
export const CheatSheetView = () => {
  const { t } = useTranslation();
  const { slug } = useParams<{ slug: string }>();
  const { data, isPending, isError, error, refetch } = useCheatSheetQuery(slug);

  return (
    <PageContainer>
      <Breadcrumbs items={[{ label: t("cheatSheets.title"), href: ROUTES.cheatSheets }, { label: data?.title ?? "…" }]} />

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} notFoundTitle={t("cheatSheets.notFound")} />
      ) : isPending ? (
        <>
          <Skeleton className="h-16 w-2/3 rounded-2xl" />
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
            <Skeleton className="h-96 rounded-3xl" />
            <Skeleton className="h-72 rounded-3xl" />
          </div>
        </>
      ) : (
        <>
          <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div className="flex min-w-0 items-center gap-3.5 lg:gap-4">
              <span className={cn("flex size-14 flex-none items-center justify-center rounded-2xl lg:size-14", toneOf(data.color))}>
                <CheatSheetIcon name={data.icon} size={24} />
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <h1 className="m-0 text-xl leading-tight font-extrabold tracking-tight wrap-break-word lg:text-2xl">{data.title}</h1>
                <p className="m-0 text-sm leading-snug text-muted">{data.subtitle}</p>
              </div>
            </div>
            {(data.prev || data.next) && (
              <nav aria-label={t("cheatPage.neighbours")} className="flex max-w-1/2 min-w-0 flex-none gap-2.5 max-lg:hidden">
                {data.prev && <Neighbour sheet={data.prev} label={t("cheatSheets.prev")} />}
                {data.next && <Neighbour sheet={data.next} label={data.next.title} next />}
              </nav>
            )}
          </header>

          <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
            {data.sections.map((section, si) => (
              <section key={si} className="overflow-hidden rounded-3xl border border-line bg-white">
                <h2 className="m-0 border-b border-line bg-bg px-5 py-3.5 text-sm font-extrabold text-slate lg:px-6">
                  {section.title}
                </h2>
                <ul className="m-0 list-none p-0">
                  {section.items.map((item, i) => (
                    <li key={i} className="flex items-center gap-4 border-t border-line px-4 py-3.5 first:border-t-0 lg:gap-5 lg:px-6">
                      <span className="flex w-24 min-w-0 flex-none flex-wrap items-baseline justify-end gap-x-1.5 text-right sm:w-28 lg:w-36">
                        <b className="text-xl leading-tight font-extrabold wrap-break-word text-ok-text lg:text-2xl">
                          {item.value}
                        </b>
                        {item.unit && <span className="text-xs font-semibold text-muted">{item.unit}</span>}
                      </span>
                      <span className="w-px self-stretch bg-line" aria-hidden="true" />
                      <span className="min-w-0 flex-1 text-sm leading-snug wrap-break-word text-ink lg:text-[15px]">{item.label}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Mobil: oldingi / keyingi pastda */}
          {(data.prev || data.next) && (
            <nav aria-label={t("cheatPage.neighbours")} className="grid grid-cols-2 gap-3 lg:hidden">
              {data.prev ? <Neighbour sheet={data.prev} label={t("cheatSheets.prev")} /> : <span />}
              {data.next && <Neighbour sheet={data.next} label={t("cheatSheets.next")} next />}
            </nav>
          )}
        </>
      )}
    </PageContainer>
  );
};

const Neighbour = ({ sheet, label, next }: { sheet: CheatSheetRef; label: string; next?: boolean }) => (
  <Link
    href={ROUTES.cheatSheet(sheet.slug)}
    title={sheet.title}
    className={cn(
      "flex h-11 min-w-0 items-center gap-2 rounded-2xl border border-line bg-white px-4 text-sm font-extrabold text-ink no-underline hover:border-navy focus-visible:border-navy lg:px-5",
      next && "justify-end",
    )}
  >
    {!next && <ChevronLeftIcon size={16} className="flex-none" />}
    <span className="truncate">{label}</span>
    {next && <ChevronRightIcon size={16} className="flex-none" />}
  </Link>
);
