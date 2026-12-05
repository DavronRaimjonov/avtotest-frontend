import type { Metadata } from "next";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

// Metadata layout'da: /topics/[id] dagi dinamik id o'qilmaydi (prefetch bloklanmaydi)
export async function generateMetadata({ params }: LayoutProps<"/[lang]/topics">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("topicsPage.title"), robots: { index: false } };
}

export default function Layout({ children }: LayoutProps<"/[lang]/topics">) {
  return children;
}
