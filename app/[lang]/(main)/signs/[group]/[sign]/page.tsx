import type { Metadata } from "next";
import { Suspense } from "react";
import { SignView } from "@/components/signs/sign";
import { DynamicMarker } from "@/components/ui/dynamic-marker";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";
import { fetchSign, toDescription } from "@/lib/server-api";

// Sarlavha va izoh — belgining o'zidan (serverda, keshlangan). Backend javob bermasa — umumiy sarlavha
export async function generateMetadata({ params }: PageProps<"/[lang]/signs/[group]/[sign]">): Promise<Metadata> {
  const { lang: raw, group, sign: slug } = await params;
  const lang = toLanguage(raw);
  const { t } = createServerI18n(lang);
  const alternates = pageAlternates(lang, ROUTES.sign(group, slug));
  try {
    const sign = await fetchSign(slug, lang);
    return {
      title: `${sign.code} ${sign.name}`,
      description: toDescription(sign.description) || t("signs.text"),
      alternates,
    };
  } catch {
    return { title: t("meta.signs"), description: t("signs.text"), alternates };
  }
}

// Ma'lumot brauzerda olinadi (useParams — Suspense ichida). DynamicMarker — metadata params o'qiydi
export default function Page() {
  return (
    <>
      <Suspense>
        <SignView />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
