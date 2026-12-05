import type { Metadata } from "next";
import { CheatSheets } from "@/components/cheat-sheets";
import { toLanguage } from "@/i18n";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";

// Sarlavha va izoh — layout'da; bu yerda ro'yxat sahifasining canonical/hreflang manzillari
export async function generateMetadata({ params }: PageProps<"/[lang]/cheat-sheets">): Promise<Metadata> {
  return { alternates: pageAlternates(toLanguage((await params).lang), ROUTES.cheatSheets) };
}

// Kartochkalar brauzerda (joriy tilda) olinadi
export default function CheatSheetsPage() {
  return <CheatSheets />;
}
