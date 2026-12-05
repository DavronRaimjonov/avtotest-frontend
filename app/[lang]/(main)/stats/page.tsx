import type { Metadata } from "next";
import { StatsPage } from "@/components/stats-page";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/stats">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("statsPage.title"), robots: { index: false } };
}

// Faqat kirganlarga (proxy): statistika va tayyorlik brauzerda token bilan olinadi
export default function Stats() {
  return <StatsPage />;
}
