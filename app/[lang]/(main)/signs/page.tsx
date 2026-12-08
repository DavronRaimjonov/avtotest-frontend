import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { JsonLd, absoluteUrl } from "@/components/seo/json-ld";
import { Prefetch } from "@/components/seo/prefetch";
import { SignGroups } from "@/components/signs";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { QUERY_KEYS } from "@/lib/query-keys";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";
import { fetchSignGroups } from "@/lib/server-api";

export async function generateMetadata({ params }: PageProps<"/[lang]/signs">): Promise<Metadata> {
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  return {
    title: t("meta.signs"),
    description: t("signs.text"),
    alternates: pageAlternates(lang, ROUTES.signs),
  };
}

// Kategoriyalar serverda olinadi (HTML'da guruhlar va havolalar bor, javob lib/server-api'da soatlab keshlanadi);
// qidiruv brauzerda. Backend javob bermasa — SignGroups o'zi so'raydi
const SignGroupsContent = async ({ params }: Pick<PageProps<"/[lang]/signs">, "params">) => {
  // So'rov paytida (build paytida emas): backend o'chiq bo'lsa build yiqilmasin
  await connection();
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  const groups = await fetchSignGroups(lang).catch(() => null);

  return (
    <Prefetch queries={groups ? [{ queryKey: QUERY_KEYS.signGroups(lang), queryFn: async () => groups }] : []}>
      <SignGroups />
      {groups && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: t("meta.signs"),
            itemListElement: groups.map((g, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: g.name,
              url: absoluteUrl(lang, ROUTES.signGroup(g.slug)),
            })),
          }}
        />
      )}
    </Prefetch>
  );
};

export default function Page({ params }: PageProps<"/[lang]/signs">) {
  return (
    <Suspense fallback={<SignGroups />}>
      <SignGroupsContent params={params} />
    </Suspense>
  );
}
