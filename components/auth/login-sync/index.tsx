"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { currentLang } from "@/i18n";
import { isLoginPath, localePath, ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";

// openLogin / askPhone / askTelegramPassword faqat holatni o'zgartiradi — shu komponent foydalanuvchini /login
// sahifasiga olib o'tadi va qaytish manzilini (returnTo) eslab qoladi. Sahifadan qaytish store'da (finishLogin, closeLogin)
export const LoginSync = () => {
  const router = useRouter();

  useEffect(() => {
    // returnTo allaqachon til prefiksi bilan (window.location) — xom router ishlatiladi
    useAuthStore.getState().setNavigate((href) => router.replace(href, { scroll: false }));

    return useAuthStore.subscribe((state, prev) => {
      if (!state.loginOpen || prev.loginOpen) return;
      const { pathname, search } = window.location;
      if (isLoginPath(pathname)) return;
      useAuthStore.setState({ returnTo: pathname + search });
      router.push(localePath(currentLang(), ROUTES.login));
    });
  }, [router]);

  return null;
};
