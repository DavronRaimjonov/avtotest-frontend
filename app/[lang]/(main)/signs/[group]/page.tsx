import type { Metadata } from "next";
import { Suspense } from "react";
import { SignGroupView } from "@/components/signs/group";
import { DynamicMarker } from "@/components/ui/dynamic-marker";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";
import { fetchSignGroup, toDescription } from "@/lib/server-api";

// Sarlavha — kategoriya nomi (serverda, keshlangan). Backend javob bermasa — umumiy sarlavha
export async function generateMetadata({ params }: PageProps<"/[lang]/signs/[group]">): Promise<Metadata> {
  const { lang: raw, group: slug } = await params;
  const lang = toLanguage(raw);
  const { t } = createServerI18n(lang);
  const alternates = pageAlternates(lang, ROUTES.signGroup(slug));
  try {
    const group = await fetchSignGroup(slug, lang);
    return { title: group.name, description: toDescription(group.description) || t("signs.text"), alternates };
  } catch {
    return { title: t("meta.signs"), description: t("signs.text"), alternates };
  }
}

// Ma'lumot brauzerda olinadi (useParams — Suspense ichida). DynamicMarker — metadata params o'qiydi
export default function Page() {
  return (
    <>
      <Suspense>
        <SignGroupView />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
