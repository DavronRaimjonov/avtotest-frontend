import type { Metadata } from "next";
import { Suspense } from "react";
import { Pricing } from "@/components/billing/pricing";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/pricing">): Promise<Metadata> {
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  return {
    title: t("meta.pricing"),
    description: t("meta.pricingDescription"),
    alternates: pageAlternates(lang, ROUTES.pricing),
  };
}

// Tariflar brauzerda olinadi (?plan= — useSearchParams, shuning uchun Suspense)
export default function PricingPage() {
  return (
    <Suspense>
      <Pricing />
    </Suspense>
  );
}
