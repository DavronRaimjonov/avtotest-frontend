import type { MetadataRoute } from "next";
import { LOCALE_CODES } from "@/i18n";
import { LANGUAGES, SITE_URL } from "@/lib/constants";
import { localePath } from "@/lib/routes";
import { INDEXABLE_PATHS } from "@/lib/seo";

// Qidiruvga ochiq statik sahifalar, har biri barcha tillarda (hreflang bilan).
// Belgilar va shpargalka kartochkalari backenddan keladi — build paytida backend bo'lmasligi mumkin,
// shuning uchun ular hozircha kiritilmagan (keyin generateSitemaps bilan qo'shish mumkin)
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
  return INDEXABLE_PATHS.flatMap((path) => {
    const languages = Object.fromEntries(LANGUAGES.map((l) => [LOCALE_CODES[l], url(localePath(l, path))]));
    return LANGUAGES.map((lang) => ({
      url: url(localePath(lang, path)),
      changeFrequency: path === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "/" ? 1 : 0.7,
      alternates: { languages },
    }));
  });
}
