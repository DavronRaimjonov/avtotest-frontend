import type { Metadata } from "next";
import { Suspense } from "react";
import { CheatSheetView } from "@/components/cheat-sheets/sheet";
import { DynamicMarker } from "@/components/ui/dynamic-marker";
import { toLanguage } from "@/i18n";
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
    return { title: sheet.title, description: toDescription(sheet.subtitle) || undefined, alternates };
  } catch {
    return { alternates };
  }
}

// Ma'lumot brauzerda olinadi (useParams — Suspense ichida). DynamicMarker — metadata params o'qiydi
export default function CheatSheetPage() {
  return (
    <>
      <Suspense>
        <CheatSheetView />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
