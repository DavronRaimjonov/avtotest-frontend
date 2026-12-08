import type { Metadata } from "next";
import { BRAND_NAME } from "@/components/layout/logo";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

// Umumiy metadata layout'da (faqat `lang`). /cheat-sheets/[slug] o'z sarlavhasini serverda oladi va
// DynamicMarker bilan ataylab dinamik ekanini bildiradi (cheat-sheets/[slug]/page.tsx)
export async function generateMetadata({ params }: LayoutProps<"/[lang]/cheat-sheets">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  // template qayta beriladi: layout'dagi oddiy title root'dagi "%s · UzPrava" shablonini bolalarga o'tkazmaydi
  return {
    title: { default: t("cheatSheets.title"), template: `%s · ${BRAND_NAME}` },
    description: t("cheatSheets.subtitle"),
  };
}

export default function Layout({ children }: LayoutProps<"/[lang]/cheat-sheets">) {
  return children;
}
