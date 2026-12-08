import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";
import { ROUTES } from "@/lib/routes";
import { pageAlternates } from "@/lib/seo";

// Sarlavha — root layout'dagi standart (meta.title). Shaxsiy panel — qidiruvga kirmaydi (follow: havolalar
// bo'yicha belgilar, darslik va h.k. ga o'tiladi); bosh sahifa sifatida landing (uz-prava.uz) indekslanadi
export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const lang = toLanguage((await params).lang);
  const { t } = createServerI18n(lang);
  return {
    description: t("meta.description"),
    alternates: pageAlternates(lang, ROUTES.home),
    robots: { index: false, follow: true },
  };
}

// Bosh panel (app.*): kirgan o'quvchiga tayyorlik, takrorlash, davom ettirish, natijalar; mehmonga — test boshlash
// va kirish taklifi. Ma'lumotlar brauzerda token bilan olinadi (components/dashboard)
export default function HomePage() {
  return <Dashboard />;
}
