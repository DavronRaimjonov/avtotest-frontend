import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import type { TestLang } from "@/@types";
import { LANGUAGES } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { DEFAULT_LANGUAGE } from "@/lib/constants";

// Ijtimoiy tarmoqlar uchun rasm (1200×630): har til o'z matni bilan, build paytida statik yig'iladi.
// Landing (uzprava-landing/app/[lang]/opengraph-image.tsx) bilan bir xil uslub
const size = { width: 1200, height: 630 };
const contentType = "image/png";

const toLang = (value: string): TestLang => (LANGUAGES.includes(value as TestLang) ? (value as TestLang) : DEFAULT_LANGUAGE);

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const { t } = createServerI18n(toLang(params.lang));
  return [{ id: "default", alt: t("meta.title"), size, contentType }];
}

// Manrope faqat rasmdagi harflar bilan Google Fonts'dan olinadi (kirill ham). Keshlanadi (cacheComponents:
// keshsiz tarmoq so'rovi bilan rasm statik yig'ilmaydi). Tarmoq bo'lmasa — null: standart shrift bilan chiziladi
async function loadManrope(weight: number, text: string): Promise<ArrayBuffer | null> {
  "use cache";
  cacheLife("days");
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Manrope:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(cssUrl, { signal: AbortSignal.timeout(5000) })).text();
    const src = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src, { signal: AbortSignal.timeout(5000) });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { t } = createServerI18n(toLang((await params).lang));
  // "UzPrava — ..." → brend alohida chiziladi, sarlavha sifatida tiredan keyingi qism
  const rest = t("meta.title").replace(/^UzPrava\s*[—-]\s*/, "");
  const title = rest.charAt(0).toLocaleUpperCase() + rest.slice(1);
  const description = t("meta.description");

  const [bold, semibold] = await Promise.all([loadManrope(800, `UzPrava${title}`), loadManrope(600, description)]);
  const fonts = [
    ...(bold ? [{ name: "Manrope", data: bold, weight: 800 as const, style: "normal" as const }] : []),
    ...(semibold ? [{ name: "Manrope", data: semibold, weight: 600 as const, style: "normal" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #0e1a3a 0%, #17264f 60%, #2f4a8a 100%)",
          color: "#ffffff",
          fontFamily: fonts.length > 0 ? "Manrope" : undefined,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="88" height="64" viewBox="0 4 80 58">
            <rect x="2" y="6" width="66" height="46" rx="8" fill="#FFC21A" />
            <rect x="2" y="6" width="66" height="9" rx="4" fill="#FFFFFF" opacity="0.35" />
            <rect x="10" y="22" width="16" height="20" rx="3" fill="#0E1A3A" />
            <rect x="32" y="24" width="28" height="4" rx="2" fill="#0E1A3A" />
            <rect x="32" y="32" width="20" height="4" rx="2" fill="#0E1A3A" opacity="0.5" />
            <circle cx="64" cy="46" r="13" fill="#22A55A" stroke="#0E1A3A" strokeWidth="3" />
            <path d="M58 46l4 4 8-8" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ display: "flex", fontSize: 52, fontWeight: 800, letterSpacing: -1 }}>
            Uz<span style={{ color: "#ffc21a" }}>Prava</span>
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.15, letterSpacing: -1.5 }}>{title}</div>

        <div style={{ display: "flex", fontSize: 28, fontWeight: 600, color: "#c9d2ea", lineHeight: 1.35 }}>{description}</div>
      </div>
    ),
    { ...size, fonts: fonts.length > 0 ? fonts : undefined },
  );
}
