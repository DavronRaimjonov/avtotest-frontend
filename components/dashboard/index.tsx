"use client";

import { useTranslation } from "react-i18next";
import { fullName } from "@/components/profile/profile-card";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { SchoolDashboardCard } from "@/components/school";
import { useMeQuery, useReadinessQuery, useStudyPlanQuery } from "@/hooks/useQuery";
import {
  ActivityMini,
  ContinueCard,
  dayMonth,
  ExpiryBanner,
  MobileHero,
  QuickTiles,
  ReadinessHero,
  RecentResults,
  ReviewMini,
  TodayTips,
  TopicMap,
} from "./cards";
import { GuestDashboard } from "./guest";
import { Skeleton } from "./ui";
import { useSessionState } from "./use-dashboard";

// Bosh panel (/). Kirgan o'quvchi — dizayn 01 (kompyuter) va M1 (telefon). Mehmon: shaxsiy ma'lumotsiz
// (test boshlash, kirish taklifi). Sessiya hali noma'lum — skeleton
export const Dashboard = () => {
  const session = useSessionState();
  if (session === null) {
    return (
      <PageContainer>
        <Skeleton className="h-20 max-w-120" />
        <Skeleton className="h-90" />
      </PageContainer>
    );
  }
  return session ? <StudentDashboard /> : <GuestDashboard />;
};

// "Seshanba, 25.11" — bugungi hafta kuni va sana
const useTodayLabel = () => {
  const { t } = useTranslation();
  const now = new Date();
  const weekday = t(`statsPage.weekday.${((now.getDay() + 6) % 7) + 1}`);
  return `${weekday.charAt(0).toLocaleUpperCase()}${weekday.slice(1)}, ${dayMonth(now)}`;
};

const StudentDashboard = () => {
  const { t } = useTranslation();
  const { data: me } = useMeQuery();
  const { data: readiness } = useReadinessQuery();
  const { data: plan } = useStudyPlanQuery();
  const today = useTodayLabel();
  const name = me?.firstName || fullName(me) || t("common.user");
  // "· imtihoningizgacha N kun qoldi" — GET /me/plan (sana yo'q yoki o'tib ketgan bo'lsa ko'rsatilmaydi)
  const examIn = plan?.daysLeft ? ` · ${t("dash.examIn", { count: plan.daysLeft })}` : "";

  return (
    <>
      <MobileHero name={name} readiness={readiness} />
      <PageContainer>
        <PageHeader
          className="max-lg:hidden"
          title={me ? t("dash.hello", { name }) : <span className="inline-block h-9 w-64 animate-pulse rounded-xl bg-soft" />}
          subtitle={`${today}${examIn}`}
        />
        <ExpiryBanner />
        <SchoolDashboardCard />

        {/* Telefon (M1): davom ettirish, bugungi maslahatlar, 2×2 havolalar, mavzular xaritasi, faollik, natijalar */}
        <div className="flex flex-col gap-4 lg:hidden">
          <ContinueCard />
          <TodayTips />
          <QuickTiles />
          <TopicMap />
          <ActivityMini />
          <RecentResults />
        </div>

        {/* Kompyuter (01): tayyorlik + maslahatlar, davom ettirish · takrorlash · faollik, 4 havola, mavzular xaritasi va natijalar */}
        <div className="flex flex-col gap-5 max-lg:hidden">
          <ReadinessHero />
          <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-[1.1fr_1fr_1fr]">
            <ContinueCard />
            <ReviewMini />
            <ActivityMini />
          </div>
          <QuickTiles layout="row" />
          <div className="grid items-stretch gap-5 xl:grid-cols-[1.3fr_1fr]">
            <TopicMap />
            <RecentResults />
          </div>
        </div>
      </PageContainer>
    </>
  );
};
