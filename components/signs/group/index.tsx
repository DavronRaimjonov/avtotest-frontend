"use client";

import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { PageContainer } from "@/components/layout/page-header";
import { QueryError, Skeleton } from "@/components/ui/states";
import { useSignGroupQuery } from "@/hooks/useQuery";
import { ROUTES } from "@/lib/routes";
import { Breadcrumbs } from "../breadcrumbs";
import { SIGN_GRID, SignCard, SignCardSkeleton } from "../sign-card";
import { SignsTestCta } from "../test-cta";

// /signs/<kategoriya> — yo'l (breadcrumbs), kategoriya nomi va tavsifi, uning barcha belgilari
export const SignGroupView = () => {
  const { t } = useTranslation();
  const { group } = useParams<{ group: string }>();
  const { data, isPending, isError, error, refetch } = useSignGroupQuery(group);

  return (
    <PageContainer>
      <Breadcrumbs items={[{ label: t("signs.title"), href: ROUTES.signs }, { label: data?.name ?? "…" }]} />

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} notFoundTitle={t("signs.notFound")} />
      ) : (
        <>
          <header className="flex max-w-180 min-w-0 flex-col gap-1.5">
            {isPending ? (
              <>
                <Skeleton className="h-10 w-72" />
                <Skeleton className="h-5 w-96 max-w-full" />
              </>
            ) : (
              <>
                <h1 className="m-0 text-xl leading-tight font-extrabold tracking-tight wrap-break-word lg:text-2xl">{data.name}</h1>
                <p className="m-0 text-sm leading-relaxed text-muted">
                  {t("signs.count", { count: data.signCount })}
                  {data.description && <> · {data.description}</>}
                </p>
              </>
            )}
          </header>
          <div className={SIGN_GRID}>
            {isPending
              ? Array.from({ length: 8 }, (_, i) => <SignCardSkeleton key={i} />)
              : data.signs.map((s) => <SignCard key={s.id} sign={s} group={group} />)}
          </div>
          <SignsTestCta wide group={group} />
        </>
      )}
    </PageContainer>
  );
};
