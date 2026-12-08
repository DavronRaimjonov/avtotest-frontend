import type { Metadata } from "next";
import type { TestLang } from "@/@types";
import { LOCALE_CODES } from "@/i18n";
import { DEFAULT_LANGUAGE, LANGUAGES } from "./constants";
import { localePath } from "./routes";

// Har bir sahifaning o'z canonical va hreflang manzillari (tilsiz yo'l: "/signs"). Nisbiy manzillar
// root layout'dagi metadataBase (SITE_URL) bilan to'liq manzilga aylanadi
export const pageAlternates = (lang: TestLang, path: string): Metadata["alternates"] => ({
  canonical: localePath(lang, path),
  languages: {
    ...Object.fromEntries(LANGUAGES.map((l) => [LOCALE_CODES[l], localePath(l, path)])),
    "x-default": localePath(DEFAULT_LANGUAGE, path),
  },
});

// Qidiruvga ochiq statik sahifalar (sitemap). Qolganlari noindex yoki kirish talab qiladi.
// Bosh sahifa ("/") — shaxsiy panel: noindex, brend so'rovlari landing (uz-prava.uz) ga tegishli
export const INDEXABLE_PATHS = ["/signs", "/lessons", "/cheat-sheets", "/pricing"] as const;

// OpenGraph umumiy qismi. og:title berilmaydi: Telegram/Facebook sahifaning <title> idan oladi (aks holda
// title'siz sahifalar layout'dagi umumiy sarlavhani ko'rsatardi). Sahifa openGraph bersa, layout'dagisi butunlay
// almashadi — shuning uchun o'zinikini shu bilan boshlaydi: { ...ogBase(lang), images: [...] }
const OG_LOCALES: Record<TestLang, string> = { uzb: "uz_UZ", uzc: "uz_UZ", ru: "ru_RU", kk: "kk_KZ" };

export const ogBase = (lang: TestLang) => ({
  type: "website" as const,
  siteName: "UzPrava",
  locale: OG_LOCALES[lang],
});
