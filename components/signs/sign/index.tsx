"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import type { SignRef } from "@/@types";
import { PageContainer } from "@/components/layout/page-header";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { QueryError, Skeleton } from "@/components/ui/states";
import { useSignQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { Breadcrumbs } from "../breadcrumbs";

// /signs/<kategoriya>/<belgi> — yo'l, katta rasm, raqam, nom, tavsif va kategoriyadagi oldingi / keyingi belgi
export const SignView = () => {
  const { t } = useTranslation();
  const { group, sign } = useParams<{ group: string; sign: string }>();
  const { data, isPending, isError, error, refetch } = useSignQuery(sign);

  return (
    <PageContainer>
      <Breadcrumbs
        items={[
          { label: t("signs.title"), href: ROUTES.signs },
          { label: data?.group.name ?? t("signs.allGroups"), href: ROUTES.signGroup(group) },
          { label: data?.code ?? "…" },
        ]}
      />

      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} notFoundTitle={t("signs.notFound")} />
      ) : isPending ? (
        <Skeleton className="h-130 rounded-3xl lg:h-88" />
      ) : (
        <>
          <section className="flex min-w-0 flex-col gap-5 rounded-3xl border border-line bg-white p-4 sm:p-6 lg:flex-row lg:items-center lg:gap-8">
            <span className="mx-auto flex aspect-square w-full max-w-64 flex-none items-center justify-center rounded-3xl bg-bg sm:max-w-72 lg:mx-0 lg:w-64">
              <span className="relative size-3/5">
                <Image src={data.imageUrl} alt={data.name} fill unoptimized priority sizes="(min-width: 640px) 175px, 155px" className="object-contain" />
              </span>
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <span className="self-start rounded-full bg-navy px-3 py-1 text-xs font-extrabold text-white tabular-nums">
                {data.code}
              </span>
              <h1 className="m-0 text-xl leading-tight font-extrabold tracking-tight wrap-break-word lg:text-2xl">{data.name}</h1>
              {data.description && <p className="m-0 text-sm leading-relaxed text-slate lg:text-[15px]">{data.description}</p>}
              {(data.prev || data.next) && (
                <nav className="flex flex-wrap gap-2.5 pt-1" aria-label={t("signsPage.neighbours")}>
                  {data.prev && <Neighbour group={group} sign={data.prev} label={t("signsPage.prev", { code: data.prev.code })} />}
                  {data.next && (
                    <Neighbour group={group} sign={data.next} label={t("signsPage.next", { code: data.next.code })} next />
                  )}
                </nav>
              )}
            </div>
          </section>
        </>
      )}
    </PageContainer>
  );
};

const Neighbour = ({ group, sign, label, next }: { group: string; sign: SignRef; label: string; next?: boolean }) => (
  <Link
    href={ROUTES.sign(group, sign.slug)}
    aria-label={label}
    className={cn(
      "flex h-11 items-center gap-2 rounded-2xl border border-line bg-white px-4 text-sm font-extrabold text-ink no-underline tabular-nums hover:border-navy focus-visible:border-navy",
    )}
  >
    {!next && <ChevronLeftIcon size={16} />}
    {sign.code}
    {next && <ChevronRightIcon size={16} />}
  </Link>
);
