import type { Metadata } from "next";
import { SignGroups } from "@/components/signs";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/signs">): Promise<Metadata> {
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  return { title: t("meta.signs"), description: t("signs.text"), alternates: pageAlternates(lang, ROUTES.signs) };
}

// Kategoriyalar va qidiruv brauzerda olinadi
export default function Page() {
  return <SignGroups />;
}
