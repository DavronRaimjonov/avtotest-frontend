import type { Metadata } from "next";
import { Variants } from "@/components/variants";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/variants">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("variantsPage.title"), robots: { index: false } };
}

// Variantlar: 20 / 10 savollik, filtrlar, pastki panel (mehmonga birinchi 3 tasi ochiq)
export default function VariantsPage() {
  return <Variants />;
}
