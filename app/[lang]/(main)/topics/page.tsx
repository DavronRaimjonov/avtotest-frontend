import type { Metadata } from "next";
import { Topics } from "@/components/topics";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";

// Sarlavha va noindex — layout'da; bu yerda izoh va o'z canonical/hreflang manzillari
export async function generateMetadata({ params }: PageProps<"/[lang]/topics">): Promise<Metadata> {
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  return { description: t("meta.topicsDescription"), alternates: pageAlternates(lang, ROUTES.topics) };
}

// Mavzular ro'yxati: har bir mavzu bo'yicha natija (kirganda /me/stats), eng sustidan boshlab
export default function TopicsPage() {
  return <Topics />;
}
