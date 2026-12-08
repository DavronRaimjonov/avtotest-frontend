import type { TestLang } from "@/@types";
import { SITE_URL } from "@/lib/constants";
import { localePath } from "@/lib/routes";

// Structured data (schema.org). "<" qochiriladi — matn ichidan </script> bilan chiqib bo'lmasin
export const JsonLd = ({ data }: { data: Record<string, unknown> }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
);

// Sahifaning to'liq manzili (tilsiz yo'l: "/signs")
export const absoluteUrl = (lang: TestLang, path: string) => `${SITE_URL}${localePath(lang, path)}`;

// Qidiruv natijasida yo'l ko'rinishi: Yo'l belgilari › Ogohlantiruvchi › 1.1
export const breadcrumbLd = (lang: TestLang, items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: absoluteUrl(lang, item.path),
  })),
});
