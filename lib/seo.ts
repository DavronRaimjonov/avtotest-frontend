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

// Qidiruvga ochiq statik sahifalar (sitemap). Qolganlari noindex yoki kirish talab qiladi
export const INDEXABLE_PATHS = ["/", "/signs", "/lessons", "/cheat-sheets", "/pricing"] as const;
