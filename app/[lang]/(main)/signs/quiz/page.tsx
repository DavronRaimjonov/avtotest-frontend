import type { Metadata } from "next";
import { Suspense } from "react";
import { SignsQuiz } from "@/components/signs-quiz";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/signs/quiz">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("meta.signsQuiz"), robots: { index: false } };
}

// Test brauzerda olinadi va tekshiriladi (useSearchParams — Suspense ichida)
export default function Page() {
  return (
    <Suspense>
      <SignsQuiz />
    </Suspense>
  );
}
