"use client";

import { useTranslation } from "react-i18next";
import { PaymentHistory } from "@/components/billing/payment-history";
import { ErrorBox, Skeleton } from "@/components/dashboard/ui";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { SchoolSection } from "@/components/school";
import { useMeQuery } from "@/hooks/useQuery";
import { PlanCard } from "./plan-card";
import { ProfileCard } from "./profile-card";

// /profile — "Profil va sozlamalar" (faqat kirganlarga, proxy). Chapda shaxsiy ma'lumotlar va sozlamalar,
// o'ngda Tarifim, To'lovlar tarixi va O'quv markaz (#school, Mini App'da yo'q)
export const Profile = () => {
  const { t } = useTranslation();
  const { data: me, isPending, isError, refetch } = useMeQuery();

  return (
    <PageContainer>
      <PageHeader title={t("shell.profileSettings")} />
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
        {isError ? (
          <ErrorBox text={t("profile.loadError")} onRetry={() => refetch()} />
        ) : isPending || !me ? (
          <Skeleton className="h-150" />
        ) : (
          <ProfileCard me={me} />
        )}
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <PlanCard />
          <PaymentHistory />
          <SchoolSection />
        </div>
      </div>
    </PageContainer>
  );
};
