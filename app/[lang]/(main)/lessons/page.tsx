import type { Metadata } from "next";
import { Suspense } from "react";
import { Lessons } from "@/components/lessons";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";

// Sarlavha — layout'da; bu yerda izoh va ro'yxat sahifasining canonical/hreflang manzillari
// (layout'ga qo'yilsa /lessons/[topic] ham /lessons ga canonical bo'lib qolardi)
export async function generateMetadata({ params }: PageProps<"/[lang]/lessons">): Promise<Metadata> {
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  return { description: t("lessons.subtitle"), alternates: pageAlternates(lang, ROUTES.lessons()) };
}

// YHQ darslik: boblar brauzerda mavzulardan tuziladi (?lesson= — useSearchParams, shuning uchun Suspense)
export default function LessonsPage() {
  return (
    <Suspense>
      <Lessons />
    </Suspense>
  );
}
