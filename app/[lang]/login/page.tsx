import type { Metadata } from "next";
import { LoginPage } from "@/components/auth/login-page";
import { toLanguage } from "@/i18n";
import { createServerI18n } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const { t } = createServerI18n(toLanguage((await params).lang));
  return { title: t("auth.titles.login"), robots: { index: false } };
}

// Header/footer'siz alohida sahifa (main guruhidan tashqarida): kirish, parolni tiklash va h.k.
export default function Page() {
  return <LoginPage />;
}
