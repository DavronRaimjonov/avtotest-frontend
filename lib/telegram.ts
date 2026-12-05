// Telegram Mini App (sayt bot ichida ochilganda). API-app.md 2.1 "Telegram Mini App".
// SDK (telegram-web-app.js) faqat Telegram ichida yuklanadi — oddiy brauzerdagi foydalanuvchilar telegram.org'ga so'rov yubormaydi

type Haptic = "success" | "error" | "warning";

export interface TelegramWebApp {
  initData: string;
  colorScheme: "light" | "dark";
  // Telegram mavzusi ranglari (#rrggbb). SDK ularni --tg-theme-* CSS o'zgaruvchilari sifatida ham qo'yadi
  themeParams: { bg_color?: string; secondary_bg_color?: string; text_color?: string; button_color?: string };
  ready: () => void;
  expand: () => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  enableClosingConfirmation: () => void;
  disableClosingConfirmation: () => void;
  openLink: (url: string) => void;
  openTelegramLink: (url: string) => void;
  requestContact: (callback: (ok: boolean) => void) => void;
  onEvent: (event: string, handler: () => void) => void;
  offEvent: (event: string, handler: () => void) => void;
  BackButton: { show: () => void; hide: () => void; onClick: (cb: () => void) => void; offClick: (cb: () => void) => void };
  HapticFeedback?: { notificationOccurred: (type: Haptic) => void };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const SDK_URL = "https://telegram.org/js/telegram-web-app.js";
// Telegram ochganda URL hash'ida tgWebAppData bo'ladi; sahifa yangilansa hash yo'qoladi — shu sabab sessiyada eslab qolamiz
const LAUNCH_KEY = "tg-mini-app";

export const isMiniAppLaunch = () => {
  if (typeof window === "undefined") return false;
  try {
    if (window.location.hash.includes("tgWebAppData")) {
      sessionStorage.setItem(LAUNCH_KEY, "1");
      return true;
    }
    return sessionStorage.getItem(LAUNCH_KEY) === "1";
  } catch {
    return window.location.hash.includes("tgWebAppData");
  }
};

// initData bo'sh bo'lmasa — haqiqatan Telegram ichida
export const getWebApp = (): TelegramWebApp | null => {
  const app = typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
  return app?.initData ? app : null;
};

// Bitta yuklash (StrictMode'da effect ikki marta ishlasa ham skript bir marta qo'shiladi)
let sdkPromise: Promise<TelegramWebApp | null> | null = null;

export const loadTelegramSdk = () => {
  sdkPromise ??= new Promise<TelegramWebApp | null>((resolve) => {
    if (window.Telegram?.WebApp) return resolve(getWebApp());
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => resolve(getWebApp());
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
  return sdkPromise;
};

// To'g'ri / xato javobda tebranish (Mini App'dan tashqarida hech narsa qilmaydi)
export const tgHaptic = (type: Haptic) => getWebApp()?.HapticFeedback?.notificationOccurred(type);

// Test paytida Mini App tasodifan yopilmasin
export const tgClosingConfirmation = (on: boolean) => {
  const app = getWebApp();
  if (on) app?.enableClosingConfirmation();
  else app?.disableClosingConfirmation();
};

// Tashqi havola: Mini App'da Telegram o'zi ochadi (t.me — Telegram ichida, qolgani brauzerda). true — ochildi
export const tgOpenLink = (url: string) => {
  const app = getWebApp();
  if (!app) return false;
  if (/^https?:\/\/t\.me\//.test(url)) app.openTelegramLink(url);
  else app.openLink(url);
  return true;
};

// Telegram mavzusi: qorong'i bo'lsa <html> ga .tg-dark (globals.css oxiridagi ranglar), sarlavha va fon moslanadi.
// Mavzu o'zgarsa (themeChanged) qayta qo'llanadi. Qaytaradi — obunani bekor qilish funksiyasi
const LIGHT_BG = "#f5f7fb";
const DARK_BG = "#0e1621";

export const applyTelegramTheme = (app: TelegramWebApp) => {
  const apply = () => {
    const dark = app.colorScheme === "dark";
    document.documentElement.classList.toggle("tg-dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    const bg = dark ? (app.themeParams.secondary_bg_color ?? DARK_BG) : LIGHT_BG;
    app.setHeaderColor(bg);
    app.setBackgroundColor(bg);
  };
  apply();
  app.onEvent("themeChanged", apply);
  return () => app.offEvent("themeChanged", apply);
};
