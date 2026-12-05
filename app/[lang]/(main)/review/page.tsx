import type { Metadata } from "next";
import { ReviewPage } from "@/components/review/page";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/review">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("reviewPage.title"), robots: { index: false } };
}

// Faqat kirganlarga (proxy): raqamlar brauzerda token bilan olinadi
export default function Review() {
  return <ReviewPage />;
}
