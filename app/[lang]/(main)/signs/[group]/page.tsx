import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { breadcrumbLd, JsonLd } from "@/components/seo/json-ld";
import { Prefetch } from "@/components/seo/prefetch";
import { SignGroupView } from "@/components/signs/group";
import { DynamicMarker } from "@/components/ui/dynamic-marker";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { QUERY_KEYS } from "@/lib/query-keys";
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
    return {
      title: group.name,
      description: toDescription(group.description) || t("signs.text"),
      alternates,
    };
  } catch {
    return { title: t("meta.signs"), description: t("signs.text"), alternates };
  }
}

// Kategoriya va uning belgilari serverda olinadi (HTML'da ro'yxat va havolalar bor)
const GroupContent = async ({ params }: Pick<PageProps<"/[lang]/signs/[group]">, "params">) => {
  // So'rov paytida: slug build paytida noma'lum, react-query vaqt belgisi prerender'ga tushmasin
  await connection();
  const { lang: raw, group: slug } = await params;
  const lang = toLanguage(raw);
  const { t } = createServerI18n(lang);
  const group = await fetchSignGroup(slug, lang).catch(() => null);

  return (
    <Prefetch queries={group ? [{ queryKey: QUERY_KEYS.signGroup(slug, lang), queryFn: async () => group }] : []}>
      <SignGroupView />
      {group && (
        <JsonLd
          data={breadcrumbLd(lang, [
            { name: t("signs.title"), path: ROUTES.signs },
            { name: group.name, path: ROUTES.signGroup(slug) },
          ])}
        />
      )}
    </Prefetch>
  );
};

export default function Page({ params }: PageProps<"/[lang]/signs/[group]">) {
  return (
    <>
      <Suspense>
        <GroupContent params={params} />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
