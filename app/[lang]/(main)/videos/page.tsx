import type { Metadata } from "next";
import { Suspense } from "react";
import { VideoLessons } from "@/components/videos";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";

// Sarlavha va noindex — layout'da; bu yerda izoh va o'z canonical/hreflang manzillari
export async function generateMetadata({ params }: PageProps<"/[lang]/videos">): Promise<Metadata> {
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  return { description: t("videosPage.subtitle"), alternates: pageAlternates(lang, ROUTES.videos()) };
}

// Darslar brauzerda mavzulardan tuziladi (?lesson= — useSearchParams, shuning uchun Suspense)
export default function VideosPage() {
  return (
    <Suspense>
      <VideoLessons />
    </Suspense>
  );
}
