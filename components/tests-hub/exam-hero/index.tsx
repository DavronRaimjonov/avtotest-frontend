"use client";

import { useTranslation } from "react-i18next";
import { ClockIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useAccess } from "@/hooks/useAccess";
import { useMetaQuery, usePlansQuery } from "@/hooks/useQuery";
import { useRouter } from "@/hooks/useRouter";
import { EXAM_DURATION_MIN, EXAM_QUESTION_COUNT } from "@/lib/constants";
import { cn, formatPrice } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";
import { requireLogin } from "@/store/login-required.store";
import { usePaywallStore } from "@/store/paywall.store";

// To'q fonda oq tugma (sariq tugma ishlatilmaydi). Mobilda (M8) — to'liq kenglikda
const btn = cn(
  "btn-hover flex h-12 w-full flex-none items-center justify-center gap-2 rounded-2xl bg-white px-6 text-sm font-extrabold whitespace-nowrap text-navy no-underline lg:w-auto",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
);

// "Real imtihon" banneri (dizayn 37, 02, M8): shartlar GET /meta → exam.
// Mehmonga — kirish oynasi, tarifsizga — paywall (final_exam) va eng arzon tarif narxi, aks holda /exam sahifasi
export const ExamHero = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  const { has, isLoading } = useAccess();
  const { data: meta } = useMetaQuery();
  const exam = meta?.exam;
  const count = exam?.questionCount ?? EXAM_QUESTION_COUNT;
  const minutes = exam?.timeLimitMin ?? EXAM_DURATION_MIN;
  const mistakes = exam?.maxMistakes ?? 2;
  const paidLocked = hasSession && !isLoading && !has("final_exam");
  const { data: plans } = usePlansQuery();
  // 02: "Standart — 45 000 so'mdan" — real imtihonni ochadigan eng arzon sotuvdagi tarif
  const cheapest = paidLocked
    ? plans?.items
        .filter((p) => !p.comingSoon && p.features.includes("final_exam"))
        .sort((a, b) => a.priceUzs - b.priceUzs)[0]
    : undefined;

  return (
    <section
      aria-labelledby="exam-hero-title"
      className={cn(
        "flex flex-col gap-4 rounded-3xl bg-navy p-4 text-white sm:p-6 lg:flex-row lg:items-center lg:gap-6",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4 lg:gap-5">
        <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-accent text-navy lg:size-16">
          <ClockIcon size={26} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-extrabold tracking-widest text-white/70 uppercase max-lg:hidden">
            {t("testsHub.hero.eyebrow")}
          </span>
          <h2 id="exam-hero-title" className="m-0 text-lg leading-tight font-extrabold lg:text-2xl">
            <span className="lg:hidden">{t("testsHub.cards.exam.title")}</span>
            <span className="max-lg:hidden">{t("testsHub.hero.title")}</span>
          </h2>
          <p className="m-0 text-[13px] leading-snug text-white/75 lg:text-sm">
            <span className="lg:hidden">{t("testsHub.hero.descShort", { count, minutes, mistakes })}</span>
            <span className="max-lg:hidden">
              {t("testsHub.hero.desc", { count, minutes, mistakes, fail: mistakes + 1 })}
            </span>
          </p>
        </div>
      </div>

      {!hasSession ? (
        <button
          type="button"
          onClick={() => requireLogin("exam", () => router.push(ROUTES.exam))}
          className={btn}
        >
          <LockIcon size={16} strokeWidth={2.4} />
          {t("testsHub.unlock")}
        </button>
      ) : paidLocked ? (
        <div className="flex flex-col items-stretch gap-2 lg:items-end">
          <button type="button" onClick={() => openPaywall("final_exam")} className={btn}>
            <LockIcon size={16} strokeWidth={2.4} />
            {t("testsHub.hero.unlockPaid")}
          </button>
          {cheapest && (
            <span className="text-center text-xs text-white/70 lg:text-right">
              {t("testsHub.hero.priceFrom", { plan: cheapest.title, price: formatPrice(cheapest.priceUzs) })}
            </span>
          )}
        </div>
      ) : (
        <Link href={ROUTES.exam} className={btn}>
          <PlayIcon size={16} />
          <span className="lg:hidden">{t("examPage.start")}</span>
          <span className="max-lg:hidden">{t("testsHub.start")}</span>
        </Link>
      )}
    </section>
  );
};
