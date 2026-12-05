import type { Metadata } from "next";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

// Umumiy metadata layout'da (faqat `lang`). /cheat-sheets/[slug] o'z sarlavhasini serverda oladi va
// DynamicMarker bilan ataylab dinamik ekanini bildiradi (cheat-sheets/[slug]/page.tsx)
export async function generateMetadata({ params }: LayoutProps<"/[lang]/cheat-sheets">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("cheatSheets.title"), description: t("cheatSheets.subtitle") };
}

export default function Layout({ children }: LayoutProps<"/[lang]/cheat-sheets">) {
  return children;
}
