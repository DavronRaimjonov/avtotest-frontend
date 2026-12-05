import type { Metadata } from "next";
import { Marathon } from "@/components/marathon";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/marathon">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("marathon.title"), robots: { index: false } };
}

export default function MarathonPage() {
  return <Marathon />;
}
