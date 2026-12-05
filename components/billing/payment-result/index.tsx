"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { ChevronLeftIcon, CheckIcon, ClockIcon, CrownIcon, HomeIcon, PlayIcon, XIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { refetchAccess, useAccess } from "@/hooks/useAccess";
import { useOrderQuery } from "@/hooks/useQuery";
import { PAYMENT_POLL_MAX_MS } from "@/lib/constants";
import { cn, formatDate } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useStartAttempt } from "@/request/mutation";

// /payment/result?orderId=123 — Click / Payme to'lovdan keyin shu yerga qaytaradi ("Orqaga" ham).
// To'lovni webhook orqali server tasdiqlaydi: "to'landi" faqat status === "paid" bo'lganda.
// Holatlar: tekshirilmoqda (o'zi yangilanadi) · qabul qilindi · bekor qilindi (+ qaytarilgan, topilmadi)
export const PaymentResult = () => {
  const { t } = useTranslation();
  return (
    <PageContainer>
      <PageHeader title={t("billingUi.resultTitle")} />
      <ResultState />
    </PageContainer>
  );
};

const ResultState = () => {
  const { t } = useTranslation();
  const orderId = Number(useSearchParams().get("orderId"));
  const [startedAt] = useState(() => Date.now());
  const { data: order, isError } = useOrderQuery(orderId, startedAt);
  const { access } = useAccess();
  const { start, isPending: starting } = useStartAttempt();

  // Pending holatda ~60 soniyadan keyin "hali tasdiqlanmadi" matni
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), PAYMENT_POLL_MAX_MS);
    return () => clearTimeout(id);
  }, []);

  const status = order?.status;
  useEffect(() => {
    if (status === "paid") refetchAccess();
  }, [status]);

  if (!orderId || isError) {
    return (
      <Shell tone="bad" icon={<XIcon size={24} strokeWidth={2.8} />} title={t("payment.notFound")} text={t("payment.notFoundText")}>
        <PrimaryLink href={ROUTES.pricing} icon={<CrownIcon size={16} />}>
          {t("paywall.cta")}
        </PrimaryLink>
      </Shell>
    );
  }

  if (!order || status === "pending") {
    return (
      <Shell
        tone="wait"
        icon={<span className="size-12 animate-spin rounded-full border-4 border-white/70 border-t-navy-2" aria-hidden="true" />}
        title={t("payment.checking")}
        text={timedOut ? t("payment.stillPending") : t("billingUi.checkingText")}
      >
        {timedOut && (
          <SecondaryLink href={ROUTES.home} icon={<HomeIcon size={16} />}>
            {t("shell.home")}
          </SecondaryLink>
        )}
      </Shell>
    );
  }

  if (status === "paid") {
    const until = access?.accessUntil ?? access?.current?.expiresAt;
    return (
      <Shell
        tone="ok"
        icon={<CheckIcon size={24} strokeWidth={3} />}
        title={t("billingUi.paidTitle")}
        text={until ? t("billingUi.paidText", { plan: order.planTitle, date: formatDate(until) }) : order.planTitle}
      >
        <button
          type="button"
          disabled={starting}
          onClick={() => start({ source: "exam", mode: "exam" })}
          className="btn-hover flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-sm font-extrabold text-white disabled:opacity-70"
        >
          <PlayIcon size={16} />
          {starting ? t("common.starting") : t("billingUi.startExam")}
        </button>
        <SecondaryLink href={ROUTES.home} icon={<HomeIcon size={16} />}>
          {t("shell.home")}
        </SecondaryLink>
      </Shell>
    );
  }

  const refunded = status === "refunded";
  return (
    <Shell
      tone={refunded ? "wait" : "bad"}
      icon={refunded ? <ClockIcon size={24} /> : <XIcon size={24} strokeWidth={2.8} />}
      title={refunded ? t("payment.refunded") : t("billingUi.cancelledTitle")}
      text={refunded ? t("payment.refundedText") : t("billingUi.cancelledText")}
    >
      <PrimaryLink href={ROUTES.pricing} icon={<ChevronLeftIcon size={16} />}>
        {t("billingUi.tryAgain")}
      </PrimaryLink>
      {refunded && (
        <SecondaryLink href={ROUTES.home} icon={<HomeIcon size={16} />}>
          {t("shell.home")}
        </SecondaryLink>
      )}
    </Shell>
  );
};

const TONES = {
  ok: { ring: "bg-ok-bg", dot: "bg-ok text-white" },
  bad: { ring: "bg-bad-bg", dot: "bg-bad text-white" },
  wait: { ring: "bg-tint-blue", dot: "" },
};

type ShellProps = {
  tone: keyof typeof TONES;
  icon: React.ReactNode;
  title: string;
  text: string;
  children?: React.ReactNode;
};

const Shell = ({ tone, icon, title, text, children }: ShellProps) => (
  <section className="flex min-h-100 min-w-0 flex-col items-center justify-center gap-4 rounded-3xl border border-line bg-white px-4 py-10 text-center sm:px-6 lg:min-h-120">
    <span className={cn("flex size-24 items-center lg:size-28 justify-center rounded-full", TONES[tone].ring)}>
      <span className={cn("flex size-14 items-center justify-center rounded-full", TONES[tone].dot)}>{icon}</span>
    </span>
    <h2 className="m-0 text-lg leading-tight font-extrabold tracking-tight lg:text-xl">{title}</h2>
    <p className="m-0 max-w-110 text-sm leading-relaxed text-muted" aria-live="polite">
      {text}
    </p>
    {children && <div className="flex w-full max-w-80 flex-col gap-2.5 pt-1">{children}</div>}
  </section>
);

type LinkProps = { href: string; icon?: React.ReactNode; children: React.ReactNode };

const PrimaryLink = ({ href, icon, children }: LinkProps) => (
  <Link
    href={href}
    className="btn-hover flex h-11 items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-sm font-extrabold text-white no-underline"
  >
    {icon}
    {children}
  </Link>
);

const SecondaryLink = ({ href, icon, children }: LinkProps) => (
  <Link
    href={href}
    className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 text-sm font-extrabold text-ink no-underline hover:border-navy"
  >
    {icon}
    {children}
  </Link>
);
