"use client";

import { useTranslation } from "react-i18next";
import { StepBar, useReviewStart } from "@/components/review";
import { LockIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useReviewQuery } from "@/hooks/useQuery";
import { ROUTES } from "@/lib/routes";
import { Card, ErrorBox, Skeleton } from "../ui";
import { cardTitle } from "./shared";

// Aqlli takrorlash (GET /me/review): "12 bugun", bosqichlar (qizil · sariq · yashil), o'rganilmoqda / o'rganildi.
// Karta /review sahifasiga olib boradi; tarifda smart_review yo'q — "Pro bilan ochiladi" (paywall)
export const ReviewMini = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useReviewQuery();
  const { onStart } = useReviewStart(data);
  if (isPending) return <Skeleton className="h-full min-h-60" />;
  if (isError) return <ErrorBox text={t("review.loadError")} onRetry={() => refetch()} />;

  const empty = data.learning === 0 && data.learned === 0;
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 className={cardTitle}>{t("reviewPage.title")}</h2>
        <span className="rounded-full bg-tint-blue px-3 py-1 text-sm font-bold text-navy-2">Pro</span>
      </div>
      <span className="flex items-baseline gap-2">
        <b className="text-[28px] leading-none font-extrabold tracking-tight">{data.dueNow}</b>
        <span className="text-base text-muted">{t("dash.todayUnit")}</span>
      </span>
      <StepBar byStep={data.byStep} className="h-2.5 gap-0.5" />
      <span className="text-sm text-muted">
        {empty
          ? t("review.empty")
          : `${t("review.learning")} ${data.learning} · ${t("review.learned")} ${data.learned}`}
      </span>
    </>
  );

  if (data.locked) {
    return (
      <Card className="flex flex-col gap-4 lg:p-7">
        {body}
        <button
          type="button"
          onClick={onStart}
          className="mt-auto flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-line px-4 text-sm font-bold text-ink hover:border-navy"
        >
          <LockIcon size={16} strokeWidth={2.4} />
          {t("reviewPage.proOnly")}
        </button>
      </Card>
    );
  }
  return (
    <Link href={ROUTES.review} className="lift flex flex-col gap-4 rounded-3xl border border-line bg-white p-5 text-ink no-underline sm:p-5 lg:p-7">
      {body}
    </Link>
  );
};
