import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { breadcrumbLd, JsonLd } from "@/components/seo/json-ld";
import { Prefetch } from "@/components/seo/prefetch";
import { SignView } from "@/components/signs/sign";
import { DynamicMarker } from "@/components/ui/dynamic-marker";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { QUERY_KEYS } from "@/lib/query-keys";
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
    // OG rasm — umumiy (belgi rasmlari SVG: Telegram/Facebook ko'rsatmaydi)
    return {
      title: `${sign.code} ${sign.name}`,
      description: toDescription(sign.description) || t("signs.text"),
      alternates,
    };
  } catch {
    return { title: t("meta.signs"), description: t("signs.text"), alternates };
  }
}

// Belgi serverda olinadi (HTML'da kontent bor), keyin brauzerdagi SignView shu keshdan chizadi
const SignContent = async ({ params }: Pick<PageProps<"/[lang]/signs/[group]/[sign]">, "params">) => {
  // So'rov paytida: slug build paytida noma'lum, react-query vaqt belgisi prerender'ga tushmasin
  await connection();
  const { lang: raw, group, sign: slug } = await params;
  const lang = toLanguage(raw);
  const { t } = createServerI18n(lang);
  const sign = await fetchSign(slug, lang).catch(() => null);

  return (
    <Prefetch queries={sign ? [{ queryKey: QUERY_KEYS.sign(slug, lang), queryFn: async () => sign }] : []}>
      <SignView />
      {sign && (
        <JsonLd
          data={breadcrumbLd(lang, [
            { name: t("signs.title"), path: ROUTES.signs },
            { name: sign.group.name, path: ROUTES.signGroup(group) },
            { name: `${sign.code} ${sign.name}`, path: ROUTES.sign(group, slug) },
          ])}
        />
      )}
    </Prefetch>
  );
};

export default function Page({ params }: PageProps<"/[lang]/signs/[group]/[sign]">) {
  return (
    <>
      <Suspense>
        <SignContent params={params} />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
