"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { notifyApiError } from "@/generics/notification";
import { currentLang } from "@/i18n";
import { splitLocale } from "@/lib/routes";
import { applyTelegramTheme, getWebApp, isMiniAppLaunch, loadTelegramSdk, tgOpenLink } from "@/lib/telegram";
import { telegramWebApp } from "@/request/auth";
import { completeAuth } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";

// Telegram Mini App (API-app.md 2.1): sayt bot ichida ochilsa — avtomatik kirish (initData), mavzu (yorug' / qorong'i),
// Telegram'ning "Orqaga" tugmasi, tashqi havolalar openLink orqali, to'lovdan qaytganda buyurtma qayta tekshiriladi.
// Oddiy brauzerda hech narsa qilmaydi (SDK ham yuklanmaydi)
export const TelegramMiniApp = () => {
  const queryClient = useQueryClient();
  const miniApp = useAuthStore((s) => s.miniApp);

  // Ishga tushirish va kirish
  useEffect(() => {
    if (!isMiniAppLaunch()) return;
    let cancelled = false;
    let offTheme: (() => void) | undefined;

    const login = async () => {
      const app = getWebApp();
      if (!app) return;
      try {
        const res = await telegramWebApp(app.initData, currentLang());
        if (res.status === "confirmed") completeAuth(queryClient, res, true);
        else if (res.status === "password_required")
          useAuthStore
            .getState()
            .askTelegramPassword({ token: res.token, isNew: res.isNew, firstName: res.firstName });
        else useAuthStore.getState().askPhone(res.token);
      } catch (error) {
        // INVALID_TELEGRAM_DATA ("Ilovani yopib, qayta oching"), ACCOUNT_BLOCKED, TELEGRAM_AUTH_DISABLED
        notifyApiError(error);
      }
    };

    loadTelegramSdk().then((app) => {
      if (cancelled || !app) return;
      app.ready();
      app.expand();
      offTheme = applyTelegramTheme(app);
      document.documentElement.classList.add("tg-mini-app");
      useAuthStore.getState().setMiniApp(() => void login());
      void login();
    });
    return () => {
      cancelled = true;
      offTheme?.();
    };
  }, [queryClient]);

  // Tashqi havolalar (to'lov, ijtimoiy tarmoqlar): Telegram o'zi ochadi, t.me — Telegram ichida
  useEffect(() => {
    if (!miniApp) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.origin === window.location.origin) return;
      if (!/^https?:$/.test(a.protocol)) return;
      if (tgOpenLink(a.href)) e.preventDefault();
    };
    document.addEventListener("click", onClick, true);

    // To'lovdan (tashqi brauzer) qaytildi — buyurtma holati qayta so'raladi
    const app = getWebApp();
    const onActivated = () => queryClient.invalidateQueries({ queryKey: ["orders"] });
    app?.onEvent("activated", onActivated);
    return () => {
      document.removeEventListener("click", onClick, true);
      app?.offEvent("activated", onActivated);
    };
  }, [miniApp, queryClient]);

  // usePathname (cacheComponents) — Suspense ichida
  return miniApp ? (
    <Suspense>
      <BackButton />
    </Suspense>
  ) : null;
};

// Ichki sahifalarda Telegram'ning "Orqaga" tugmasi, bosh sahifada yashiriladi
const BackButton = () => {
  const router = useRouter();
  const pathname = usePathname();
  const isHome = splitLocale(pathname).path === "/";

  useEffect(() => {
    const app = getWebApp();
    if (!app) return;
    const back = () => router.back();
    if (isHome) {
      app.BackButton.hide();
      return;
    }
    app.BackButton.show();
    app.BackButton.onClick(back);
    return () => app.BackButton.offClick(back);
  }, [isHome, router]);

  return null;
};
