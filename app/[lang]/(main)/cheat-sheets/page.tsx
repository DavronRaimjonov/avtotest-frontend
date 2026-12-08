import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheatSheets } from "@/components/cheat-sheets";
import { Prefetch } from "@/components/seo/prefetch";
import { toLanguage } from "@/i18n";
import { QUERY_KEYS } from "@/lib/query-keys";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";
import { fetchCheatSheets } from "@/lib/server-api";

// Sarlavha va izoh — layout'da; bu yerda ro'yxat sahifasining canonical/hreflang manzillari
export async function generateMetadata({ params }: PageProps<"/[lang]/cheat-sheets">): Promise<Metadata> {
  return { alternates: pageAlternates(toLanguage((await params).lang), ROUTES.cheatSheets) };
}

// Kartochkalar serverda olinadi (HTML'da ro'yxat va havolalar bor, javob lib/server-api'da soatlab keshlanadi).
// Backend javob bermasa — CheatSheets o'zi so'raydi
const CheatSheetsContent = async ({ params }: Pick<PageProps<"/[lang]/cheat-sheets">, "params">) => {
  // So'rov paytida (build paytida emas): backend o'chiq bo'lsa build yiqilmasin
  await connection();
  const lang = toLanguage((await params).lang);
  const sheets = await fetchCheatSheets(lang).catch(() => null);
  return (
    <Prefetch queries={sheets ? [{ queryKey: QUERY_KEYS.cheatSheets(lang), queryFn: async () => sheets }] : []}>
      <CheatSheets />
    </Prefetch>
  );
};

export default function CheatSheetsPage({ params }: PageProps<"/[lang]/cheat-sheets">) {
  return (
    <Suspense fallback={<CheatSheets />}>
      <CheatSheetsContent params={params} />
    </Suspense>
  );
}
