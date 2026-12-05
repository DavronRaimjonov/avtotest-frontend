import type { Metadata } from "next";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

// Metadata layout'da: /videos/[topic] dagi dinamik slug o'qilmaydi, sahifa prefetch'i bloklanmaydi
export async function generateMetadata({ params }: LayoutProps<"/[lang]/videos">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("videosPage.title"), robots: { index: false } };
}

export default function Layout({ children }: LayoutProps<"/[lang]/videos">) {
  return children;
}
