import type { MetadataRoute } from "next";
import { connection } from "next/server";
import type { TestLang } from "@/@types";
import { LOCALE_CODES } from "@/i18n";
import { DEFAULT_LANGUAGE, LANGUAGES, SITE_URL } from "@/lib/constants";
import { localePath, ROUTES } from "@/lib/routes";
import { INDEXABLE_PATHS } from "@/lib/seo";
import { fetchCheatSheets, fetchSignGroup, fetchSignGroups } from "@/lib/server-api";

// Qidiruvga ochiq sahifalar, har biri barcha tillarda (hreflang bilan): statik bo'limlar + backenddagi
// belgi kategoriyalari, belgilar va shpargalka kartochkalari. Slug'lar tilga bog'liq emas — standart tildan olinadi.
// Backend javob bermasa faqat statik bo'limlar qoladi; ma'lumot lib/server-api keshidan (soatiga yangilanadi)

type Entry = { path: string; priority: number; changeFrequency: "weekly" | "monthly" };

const dynamicEntries = async (): Promise<Entry[]> => {
  const lang: TestLang = DEFAULT_LANGUAGE;
  const [groups, sheets] = await Promise.all([
    fetchSignGroups(lang).catch(() => []),
    fetchCheatSheets(lang).catch(() => []),
  ]);
  const details = await Promise.all(groups.map((g) => fetchSignGroup(g.slug, lang).catch(() => null)));

  return [
    ...groups.map((g) => ({ path: ROUTES.signGroup(g.slug), priority: 0.7, changeFrequency: "monthly" as const })),
    ...details.flatMap((group) =>
      (group?.signs ?? []).map((s) => ({
        path: ROUTES.sign(group!.slug, s.slug),
        priority: 0.6,
        changeFrequency: "monthly" as const,
      })),
    ),
    ...sheets.map((c) => ({ path: ROUTES.cheatSheet(c.slug), priority: 0.6, changeFrequency: "monthly" as const })),
  ];
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // So'rov paytida (build paytida emas): backend o'chiq bo'lsa build yiqilmasin
  await connection();
  const url = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
  const entries: Entry[] = [
    ...INDEXABLE_PATHS.map((path) => ({ path, priority: 0.8, changeFrequency: "weekly" as const })),
    ...(await dynamicEntries()),
  ];

  return entries.flatMap(({ path, priority, changeFrequency }) => {
    const languages = Object.fromEntries(LANGUAGES.map((l) => [LOCALE_CODES[l], url(localePath(l, path))]));
    return LANGUAGES.map((lang) => ({ url: url(localePath(lang, path)), changeFrequency, priority, alternates: { languages } }));
  });
}
