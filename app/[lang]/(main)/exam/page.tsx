import type { Metadata } from "next";
import { ExamStart } from "@/components/exam-start";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/exam">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("examPage.title"), robots: { index: false } };
}

// Real imtihon: shartlar, test tili va boshlash (tarif bilan)
export default function ExamPage() {
  return <ExamStart />;
}
