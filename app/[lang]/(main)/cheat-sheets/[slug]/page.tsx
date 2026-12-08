import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheatSheetView } from "@/components/cheat-sheets/sheet";
import { breadcrumbLd, JsonLd } from "@/components/seo/json-ld";
import { Prefetch } from "@/components/seo/prefetch";
import { DynamicMarker } from "@/components/ui/dynamic-marker";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { QUERY_KEYS } from "@/lib/query-keys";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";
import { fetchCheatSheet, toDescription } from "@/lib/server-api";

// Sarlavha va izoh — kartochkaning o'zidan (serverda, keshlangan). Backend javob bermasa —
// cheat-sheets/layout.tsx dagi umumiy sarlavha qoladi
export async function generateMetadata({ params }: PageProps<"/[lang]/cheat-sheets/[slug]">): Promise<Metadata> {
  const { lang: raw, slug } = await params;
  const lang = toLanguage(raw);
  const alternates = pageAlternates(lang, ROUTES.cheatSheet(slug));
  try {
    const sheet = await fetchCheatSheet(slug, lang);
    return {
      title: sheet.title,
      description: toDescription(sheet.subtitle) || undefined,
      alternates,
    };
  } catch {
    return { alternates };
  }
}

// Kartochka serverda olinadi (HTML'da jadval matni bor), keyin brauzerdagi CheatSheetView shu keshdan chizadi
const SheetContent = async ({ params }: Pick<PageProps<"/[lang]/cheat-sheets/[slug]">, "params">) => {
  // So'rov paytida: slug build paytida noma'lum, react-query vaqt belgisi prerender'ga tushmasin
  await connection();
  const { lang: raw, slug } = await params;
  const lang = toLanguage(raw);
  const { t } = createServerI18n(lang);
  const sheet = await fetchCheatSheet(slug, lang).catch(() => null);

  return (
    <Prefetch queries={sheet ? [{ queryKey: QUERY_KEYS.cheatSheet(slug, lang), queryFn: async () => sheet }] : []}>
      <CheatSheetView />
      {sheet && (
        <JsonLd
          data={breadcrumbLd(lang, [
            { name: t("cheatSheets.title"), path: ROUTES.cheatSheets },
            { name: sheet.title, path: ROUTES.cheatSheet(slug) },
          ])}
        />
      )}
    </Prefetch>
  );
};

export default function CheatSheetPage({ params }: PageProps<"/[lang]/cheat-sheets/[slug]">) {
  return (
    <>
      <Suspense>
        <SheetContent params={params} />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
