"use client";

import Image from "next/image";
import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { SearchIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { EmptyState, QueryError, Skeleton } from "@/components/ui/states";
import { useSignGroupsQuery, useSignSearchQuery } from "@/hooks/useQuery";
import { ROUTES } from "@/lib/routes";
import { SIGN_GRID, SignCard, SignCardSkeleton } from "./sign-card";
import { SignsTestCta } from "./test-cta";

// /signs — 7 ta guruh kartochkasi (namuna belgi, nomi, tavsifi), qidiruv (raqam yoki nom) va "Belgilar testi" promo-kartasi.
// Login shart emas
export const SignGroups = () => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const deferred = useDeferredValue(search);
  const groups = useSignGroupsQuery();
  const results = useSignSearchQuery(deferred);
  const searching = deferred.trim().length > 0;
  // Qidiruv natijasida kategoriya slug'i yo'q — id bo'yicha topiladi (API slug o'rniga id ham qabul qiladi)
  const groupSlug = (groupId: number) => groups.data?.find((g) => g.id === groupId)?.slug ?? String(groupId);
  const signTotal = groups.data?.reduce((sum, g) => sum + g.signCount, 0) ?? 0;

  return (
    <PageContainer>
      <PageHeader
        title={t("signs.title")}
        subtitle={
          groups.data
            ? t("signsPage.summary", { groups: groups.data.length, signs: signTotal })
            : t("signsPage.subtitle")
        }
      >
        <SignSearch value={search} onChange={setSearch} />
      </PageHeader>

      {searching ? (
        <section aria-live="polite" aria-label={t("signsPage.results")} className="flex flex-col gap-4">
          {results.isError ? (
            <QueryError error={results.error} onRetry={() => results.refetch()} />
          ) : results.data?.length === 0 ? (
            <EmptyState icon="🔎" title={t("signs.noResults")} text={t("signsPage.noResultsText")} />
          ) : (
            <div className={SIGN_GRID}>
              {results.isPending
                ? Array.from({ length: 8 }, (_, i) => <SignCardSkeleton key={i} />)
                : results.data?.map((s) => <SignCard key={s.id} sign={s} group={groupSlug(s.groupId)} />)}
            </div>
          )}
        </section>
      ) : groups.isError ? (
        <QueryError error={groups.error} onRetry={() => groups.refetch()} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {groups.isPending
            ? Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-28 rounded-3xl sm:h-52" />)
            : groups.data.map((g) => (
                <Link
                  key={g.id}
                  href={ROUTES.signGroup(g.slug)}
                  className="lift flex min-w-0 flex-row items-center gap-4 rounded-3xl border border-line bg-white p-4 text-ink no-underline sm:flex-col sm:items-stretch sm:gap-4 lg:p-5"
                >
                  <span className="relative flex size-16 flex-none items-center justify-center rounded-2xl bg-bg sm:h-20 sm:w-full">
                    {g.previewImageUrl && (
                      <span className="relative size-11 sm:size-14">
                        <Image src={g.previewImageUrl} alt="" fill unoptimized sizes="56px" className="object-contain" />
                      </span>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5 sm:gap-2.5">
                    <b className="text-[15px] leading-snug wrap-break-word sm:text-base">{g.name}</b>
                    {g.description && (
                      <span className="line-clamp-2 text-[13px] leading-normal text-muted sm:text-sm">{g.description}</span>
                    )}
                  </span>
                </Link>
              ))}
          {!groups.isPending && <SignsTestCta />}
        </div>
      )}
    </PageContainer>
  );
};

export const SignSearch = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const { t } = useTranslation();
  return (
    <label className="relative w-full lg:max-w-130">
      <span className="sr-only">{t("signs.search")}</span>
      <SearchIcon size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-subtle" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("signsPage.searchPlaceholder")}
        className="h-11 w-full rounded-2xl border border-line bg-white pr-4 pl-11 text-sm outline-none placeholder:text-subtle focus:border-navy focus-visible:ring-2 focus-visible:ring-navy/20"
      />
    </label>
  );
};
