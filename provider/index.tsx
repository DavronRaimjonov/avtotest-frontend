"use client";

import { isServer, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { I18nextProvider } from "react-i18next";
import { Toaster } from "sonner";
import type { TestLang } from "@/@types";
import { LoginRequiredDialog } from "@/components/auth/login-required";
import { LoginSync } from "@/components/auth/login-sync";
import { PaywallModal } from "@/components/billing/paywall-modal";
import { TelegramMiniApp } from "@/components/telegram-mini-app";
import { applyI18nMessages, createI18n, type I18nMessages } from "@/i18n";
import { getQueryClient } from "@/lib/query-client";
import { hasAuthTokens } from "@/request/token";
import { useAuthStore } from "@/store/auth.store";

type Props = { lang: TestLang; messages: I18nMessages; children: React.ReactNode };

export default function ProviderApi({ lang, messages, children }: Props) {
  const queryClient = getQueryClient();

  // lang — URL'dan, messages — shu til tarjimalari (app/[lang]/layout). Serverda har so'rovga alohida instance,
  // brauzerda yagona: tarjimalar birinchi renderdan oldin sinxron qo'shiladi — hydration'da matn "sakramaydi"
  const [i18n] = useState(() => (isServer ? createI18n(lang, messages) : applyI18nMessages(lang, messages)));

  // Sessiya bor-yo'qligi mount'dan keyin cookie'dan o'qiladi.
  // Vkladkaga qaytilganda ham — boshqa vkladkada kirilgan yoki chiqilgan bo'lishi mumkin
  useEffect(() => {
    const sync = () => useAuthStore.getState().setHasSession(hasAuthTokens());
    sync();
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, []);

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        {children}
        <PaywallModal />
        {/* openLogin → /login sahifasiga o'tkazadi */}
        <LoginSync />
        {/* Mehmon yopiq bo'limni bosganda "Kirish kerak" oynasi (requireLogin) */}
        <LoginRequiredDialog />
        {/* Sayt Telegram bot ichida ochilganda (Mini App): avtomatik kirish, Orqaga tugmasi */}
        <TelegramMiniApp />
        {/* Header (sticky) ustida emas, ostida chiqadi */}
        <Toaster position="top-center" richColors closeButton offset={84} mobileOffset={{ top: 72 }} duration={4000} />
      </QueryClientProvider>
    </I18nextProvider>
  );
}
