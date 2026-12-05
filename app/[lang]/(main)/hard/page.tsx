import type { Metadata } from "next";
import { HardQuestions } from "@/components/hard";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/hard">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("hardPage.title"), robots: { index: false } };
}

export default function HardPage() {
  return <HardQuestions />;
}
