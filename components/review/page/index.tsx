"use client";

import { useTranslation } from "react-i18next";
import { byPrice, priceNumber } from "@/components/billing/utils";
import { Card, ErrorBox, Skeleton } from "@/components/dashboard/ui";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { CheckIcon, CrownIcon, LockIcon, PlayIcon, RepeatIcon, XIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { usePlansQuery, useReviewQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { StepBar, useReviewStart } from "@/components/review";
import { reviewWhen } from "@/components/review/when";

// /review — Aqlli takrorlash (Pro): bugun nechta savol, o'rganilmoqda / o'rganildi / ertaga, bosqichlar,
// "Qanday ishlaydi" va tarifsizga "Takrorlash testi Pro tarifida" taklifi. Raqamlar hammaga ko'rinadi
export const ReviewPage = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useReviewQuery();

  return (
    <PageContainer>
      <PageHeader title={t("reviewPage.title")} subtitle={t("reviewPage.subtitle")} />
      {isError ? (
        <ErrorBox text={t("review.loadError")} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            {isPending ? <Skeleton className="h-80" /> : <TodayCard />}
            <HowItWorks intervals={data?.intervalsDays ?? [1, 3, 7]} />
          </div>
          {data?.locked && <ProOffer />}
        </>
      )}
    </PageContainer>
  );
};

const TodayCard = () => {
  const { t } = useTranslation();
  const { data } = useReviewQuery();
  const { onStart, loading } = useReviewStart(data);
  if (!data) return null;

  const empty = data.learning === 0 && data.learned === 0;
  const due = data.dueNow > 0;

  if (empty) {
    return (
      <Card className="flex min-w-0 flex-col items-start gap-3 max-sm:p-4">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-ok-bg text-xl">🎉</span>
        <h2 className="m-0 text-base font-extrabold lg:text-lg">{t("reviewPage.emptyTitle")}</h2>
        <p className="m-0 text-sm leading-relaxed text-muted">{t("review.empty")}</p>
        <Link
          href={ROUTES.tests}
          className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white no-underline"
        >
          <PlayIcon size={16} />
          {t("common.start")}
        </Link>
      </Card>
    );
  }

  const stats = [
    { value: data.learning, label: t("review.learning") },
    { value: data.learned, label: t("review.learned") },
    { value: data.dueNext24h, label: t("reviewPage.tomorrow") },
  ];

  return (
    <Card className="flex min-w-0 flex-col gap-5 max-sm:p-4">
      <h2 className="m-0 flex items-center gap-2.5 text-base leading-tight font-extrabold lg:text-lg">
        <span className="flex size-8 flex-none items-center justify-center rounded-lg bg-accent text-navy">
          <RepeatIcon size={18} />
        </span>
        {due ? t("review.dueNow", { count: data.dueNow }) : t("reviewPage.noneToday")}
      </h2>
      {!due && data.nextDueAt && (
        <p className="m-0 -mt-3 text-[13px] text-muted">{t("review.nothingToday", { date: reviewWhen(data.nextDueAt, t) })}</p>
      )}

      <dl className="m-0 flex flex-wrap gap-x-10 gap-y-3">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse gap-1">
            <dt className="text-[13px] text-muted">{s.label}</dt>
            <dd className="m-0 text-2xl leading-none font-extrabold lg:text-[32px]">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3">
        <StepBar byStep={data.byStep} />
        <span className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-bold text-slate">
          {data.byStep.map((n, i) => (
            <span key={i}>{t("reviewPage.stepCount", { step: i + 1, count: n })}</span>
          ))}
        </span>
      </div>

      <button
        type="button"
        onClick={onStart}
        disabled={(!due && !data.locked) || loading}
        className={cn(
          "flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-50",
          data.locked ? "bg-soft text-ink hover:bg-tint-blue" : "btn-hover bg-navy text-white",
        )}
      >
        {data.locked ? <LockIcon size={18} strokeWidth={2.4} /> : <PlayIcon size={14} />}
        {loading ? t("common.starting") : data.locked ? t("reviewPage.proOnly") : t("review.start")}
      </button>
    </Card>
  );
};

// 1, 3, 7 kun → xato · 1-to'g'ri · 2-to'g'ri · o'rganildi
const HowItWorks = ({ intervals }: { intervals: number[] }) => {
  const { t } = useTranslation();
  const [d1 = 1, d2 = 3, d3 = 7] = intervals;
  const steps = [
    { mark: <XIcon size={16} strokeWidth={3} />, tone: "bg-bad-bg text-bad", title: t("reviewPage.how.wrong"), text: t("reviewPage.how.after", { count: d1 }) },
    { mark: "1", tone: "bg-tint-yellow text-tint-yellow-fg", title: t("reviewPage.how.right1"), text: t("reviewPage.how.again", { count: d2 }) },
    { mark: "2", tone: "bg-tint-blue text-navy-2", title: t("reviewPage.how.right2"), text: t("reviewPage.how.again", { count: d3 }) },
    { mark: <CheckIcon size={16} strokeWidth={3} />, tone: "bg-ok-bg text-ok-text", title: t("reviewPage.how.right3"), text: t("reviewPage.how.learned") },
  ];
  return (
    <Card className="flex min-w-0 flex-col gap-4 max-sm:p-4">
      <h2 className="m-0 text-base font-extrabold lg:text-lg">{t("reviewPage.how.title")}</h2>
      <ol className="m-0 flex list-none flex-col gap-4 p-0">
        {steps.map((s) => (
          <li key={s.title} className="flex items-center gap-3">
            <span className={cn("flex size-10 flex-none items-center justify-center rounded-full text-sm font-extrabold", s.tone)}>
              {s.mark}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <b className="text-sm font-extrabold">{s.title}</b>
              <span className="text-[13px] text-muted">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
};

// Tarifsizga: "Takrorlash testi Pro tarifida" + eng arzon smart_review'li tarif narxi
const ProOffer = () => {
  const { t } = useTranslation();
  const { data } = usePlansQuery();
  const plan = byPrice((data?.items ?? []).filter((p) => !p.comingSoon && p.features.includes("smart_review")))[0];
  return (
    <Card className="flex flex-wrap items-center gap-4 max-sm:p-4">
      <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-tint-blue text-navy-2">
        <CrownIcon size={22} />
      </span>
      <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
        <b className="text-base font-extrabold">{t("reviewPage.offerTitle", { plan: plan?.title ?? "Pro" })}</b>
        <span className="text-[13px] text-muted">{t("reviewPage.offerText")}</span>
      </div>
      <Link
        href={ROUTES.pricing}
        className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white no-underline max-sm:w-full"
      >
        <CrownIcon size={16} />
        {plan ? `${plan.title} — ${priceNumber(plan.priceUzs)} ${t("pricing.currency")}` : t("paywall.cta")}
      </Link>
    </Card>
  );
};
