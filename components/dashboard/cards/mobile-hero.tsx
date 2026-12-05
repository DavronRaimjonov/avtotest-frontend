"use client";

import { useTranslation } from "react-i18next";
import type { Readiness } from "@/@types";
import { BrandMark, BrandName } from "@/components/layout/logo";
import { PlanBadge } from "@/components/layout/plan-badge";
import { UserAvatar } from "@/components/layout/user-avatar";
import { Link } from "@/components/ui/link";
import { useDailyStatsQuery, useStatsQuery } from "@/hooks/useQuery";
import { ROUTES } from "@/lib/routes";
import { FlameIcon, TargetIcon, TrophyIcon } from "../icons";
import { ReadinessRing } from "../ring";
import { ChangePill, LevelPill, toReadyText } from "./readiness";

// Telefon (M1): logo + tarif belgisi, "Salom, / Aziz! 👋", tayyorlik kartasi va 3 ta ko'rsatkich.
// Mehmonga — "Kirish" avatar va taklif matni
export const MobileHero = ({ name, readiness, guest }: { name: string; readiness?: Readiness; guest?: boolean }) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6 rounded-b-[32px] bg-navy px-4 pt-6 pb-7 text-white sm:px-6 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <Link href={ROUTES.home} aria-label="UzPrava" className="flex flex-none items-center gap-2 no-underline">
          <BrandMark className="h-8 w-auto" />
          <BrandName className="text-lg" />
        </Link>
        {guest ? <UserAvatar className="h-10" /> : <PlanBadge short className="min-w-0 shrink max-[360px]:px-2.5 max-[360px]:text-xs" />}
      </div>
      {guest ? (
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="m-0 text-xl leading-tight font-extrabold tracking-tight">{t("dash.guestTitle")}</h1>
          <span className="text-base text-pale">{t("dash.guestSubtitle")}</span>
        </div>
      ) : (
        <>
          <h1 className="m-0 flex flex-col gap-1 leading-tight">
            <span className="text-sm font-medium text-pale">{t("dash.helloShort")}</span>
            <span className="text-2xl font-extrabold tracking-tight">
              {name}! <span aria-hidden="true">👋</span>
            </span>
          </h1>
          <div className="flex items-center gap-5 rounded-3xl bg-white/6 p-5">
            <ReadinessRing value={readiness?.score ?? null} className="size-28" />
            <div className="flex min-w-0 flex-col items-start gap-2.5">
              <b className="text-base leading-tight font-bold">{t("readiness.title")}</b>
              {readiness && (
                <>
                  <span className="flex flex-wrap items-center gap-2">
                    <LevelPill level={readiness.level} />
                    <ChangePill value={readiness.change7d} short />
                  </span>
                  <span className="text-sm text-pale">{toReadyText(t, readiness.score, true)}</span>
                </>
              )}
            </div>
          </div>
          <HeroTiles />
        </>
      )}
    </div>
  );
};

// Telefon sarlavhasidagi 3 ta ko'rsatkich: ketma-ket kunlar (daily streak) · imtihonlar (o'tdi / jami) · aniqlik
const HeroTiles = () => {
  const { t } = useTranslation();
  const { data: daily } = useDailyStatsQuery(35);
  const { data: stats } = useStatsQuery();
  const tiles = [
    { key: "streak", Icon: FlameIcon, value: daily?.streak ? t("dash.days", { count: daily.streak.current }) : "—", label: t("dash.streakShort") },
    { key: "exams", Icon: TrophyIcon, value: stats ? `${stats.examsPassed} / ${stats.exams}` : "—", label: t("dash.examsShort") },
    { key: "accuracy", Icon: TargetIcon, value: stats?.correctRate != null ? `${stats.correctRate}%` : "—", label: t("dash.accuracyShort") },
  ];
  return (
    <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0">
      {tiles.map(({ key, Icon, value, label }) => (
        <li key={key} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/6 px-2 py-4 text-center">
          <Icon size={20} className="text-accent" />
          <b className="text-base leading-tight font-extrabold">{value}</b>
          <span className="text-sm text-pale">{label}</span>
        </li>
      ))}
    </ul>
  );
};
