import type { Metadata } from "next";
import { TestsHub } from "@/components/tests-hub";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/tests">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("testsHub.title"), robots: { index: false } };
}

// Testlar markazi: barcha bo'limlar kartalari va tasodifiy test paneli
export default function TestsPage() {
  return <TestsHub />;
}
