import type { Metadata } from "next";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

// Metadata layout'da: bu segmentda faqat `lang` bor (generateStaticParams bilan oldindan ma'lum),
// sahifadagi dinamik id o'qilmaydi, shuning uchun sahifa prefetch'i bloklanmaydi
export async function generateMetadata({ params }: LayoutProps<"/[lang]/test">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("meta.test"), robots: { index: false } };
}

export default function Layout({ children }: LayoutProps<"/[lang]/test">) {
  return children;
}
