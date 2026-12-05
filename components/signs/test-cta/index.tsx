"use client";

import { useTranslation } from "react-i18next";
import { PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { signsQuizHref } from "@/components/signs-quiz/helpers";
import { cn } from "@/lib/helpers";

// "Belgilarni bilasizmi?" — sariq promo-karta, belgilar testiga (/signs/quiz) olib boradi.
// wide — sahifa kengligida (guruh sahifasi): matn chapda, tugma o'ngda.
// group — kategoriya slug'i: test faqat shu guruh belgilari bo'yicha
export const SignsTestCta = ({ className, wide, group }: { className?: string; wide?: boolean; group?: string }) => {
  const { t } = useTranslation();

  return (
    <section
      className={cn(
        "flex min-w-0 flex-col justify-center gap-3.5 rounded-3xl border border-accent/40 bg-tint-yellow p-4 lg:p-5",
        wide && "sm:flex-row sm:items-center sm:justify-between sm:gap-6 lg:px-6",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="m-0 text-base leading-snug font-extrabold text-ink">{t("signsPage.ctaTitle")}</h2>
        <p className="m-0 text-sm leading-snug text-slate">
          {group ? t("signsPage.ctaGroupText") : t("signsPage.ctaQuizText")}
        </p>
      </div>
      <Link
        href={signsQuizHref(group)}
        className={cn(
          "btn-hover flex h-11 w-full flex-none items-center justify-center gap-2 rounded-2xl bg-navy px-5 text-sm font-extrabold text-white no-underline",
          wide && "sm:w-auto sm:px-8",
        )}
      >
        <PlayIcon size={16} />
        {group ? t("signsPage.ctaGroupButton") : t("signsPage.ctaQuizButton")}
      </Link>
    </section>
  );
};
