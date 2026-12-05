"use client";

import { useTranslation } from "react-i18next";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { ChartIcon, GridIcon, PlayIcon, RepeatIcon, TelegramIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useGuestLimits } from "@/hooks/useGuestLimits";
import { useMetaQuery } from "@/hooks/useQuery";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { MobileHero, QuickTiles } from "./cards";
import { Card } from "./ui";

// Mehmon bosh paneli: shaxsiy ma'lumotsiz. Tasodifiy test (20 savolgacha) va 1–3-variantlar ochiq,
// qolgani — kirish bilan (natija, xatolar, tayyorlik saqlanadi)
export const GuestDashboard = () => {
  const { t } = useTranslation();
  const openLogin = useAuthStore((s) => s.openLogin);
  const { limits } = useGuestLimits();
  const { data: meta } = useMetaQuery();
  const { start, isPending } = useStartAttempt();
  const perks = [
    { Icon: ChartIcon, text: t("dash.guestPerkReadiness") },
    { Icon: RepeatIcon, text: t("dash.guestPerkMistakes") },
    { Icon: GridIcon, text: t("dash.guestPerkVariants") },
  ];

  return (
    <>
      <MobileHero name="" guest />
      <PageContainer>
        <PageHeader className="max-lg:hidden" title={t("dash.guestTitle")} subtitle={t("dash.guestSubtitle")} />

        <div className="grid items-stretch gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="flex flex-col justify-between gap-6 rounded-3xl bg-navy p-5 text-white sm:p-6">
            <div className="flex flex-col gap-3">
              <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-sm font-extrabold text-accent">
                {t("dash.guestBadge")}
              </span>
              <h2 className="m-0 text-xl leading-tight font-extrabold tracking-tight sm:text-2xl">{t("dash.guestStartTitle")}</h2>
              <p className="m-0 max-w-130 text-sm leading-relaxed text-pale sm:text-base">
                {t("dash.guestStartText", {
                  count: limits.maxTestSize,
                  total: meta?.questionCount ? new Intl.NumberFormat("ru-RU").format(meta.questionCount) : "1300+",
                })}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => start({ source: "random", mode: "practice", count: limits.maxTestSize })}
                className="btn-hover shine flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-7 text-base font-extrabold text-navy disabled:opacity-70 max-sm:w-full"
              >
                <PlayIcon size={16} />
                {isPending ? t("common.starting") : t("common.start")}
              </button>
              <Link
                href={ROUTES.variants}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/25 px-6 text-sm font-bold text-white no-underline hover:bg-white/10 max-sm:w-full"
              >
                <GridIcon size={18} />
                {t("dash.freeVariants", { count: limits.freeVariants })}
              </Link>
            </div>
          </section>

          <Card className="flex flex-col gap-5 sm:p-6">
            <div className="flex flex-col gap-2">
              <h2 className="m-0 text-lg font-extrabold sm:text-xl">{t("dash.guestLoginTitle")}</h2>
              <p className="m-0 text-sm leading-relaxed text-muted">{t("dash.guestLoginText")}</p>
            </div>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {perks.map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm font-semibold">
                  <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-tint-blue text-navy-2">
                    <Icon size={18} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => openLogin()}
              className="btn-hover mt-auto flex h-12 items-center justify-center gap-2 rounded-2xl bg-navy text-sm font-extrabold text-white"
            >
              <TelegramIcon size={18} />
              {t("dash.guestLogin")}
            </button>
          </Card>
        </div>

        <QuickTiles className="lg:grid-cols-4 lg:gap-6" />
      </PageContainer>
    </>
  );
};
