import type { AttemptSource, AttemptStatus, TestLang } from "@/@types";
import { DEFAULT_LANGUAGE, GUEST_ID, LANGUAGES } from "./constants";

// Yo'llar tilsiz yoziladi; Link / useRouter (components/ui/link, hooks/useRouter) til prefiksini o'zi qo'shadi
export const ROUTES = {
  home: "/",
  // Kirish (telefon + parol, Telegram), parolni tiklash/almashtirish — hammasi shu sahifada
  login: "/login",
  variants: "/variants",
  // Testlar markazi: barcha bo'limlar (?tab=variants|topics|random|hard|marathon|saved)
  tests: "/tests",
  topics: "/topics",
  topic: (id: number | string) => `/topics/${id}`,
  // Real imtihon: shartlar va boshlash
  exam: "/exam",
  hard: "/hard",
  marathon: "/marathon",
  stats: "/stats",
  // Aqlli takrorlash (Pro)
  review: "/review",
  test: (attemptId: string) => `/test/${attemptId}`,
  result: (attemptId: string) => `/result/${attemptId}`,
  signs: "/signs",
  signGroup: (group: string) => `/signs/${group}`,
  sign: (group: string, sign: string) => `/signs/${group}/${sign}`,
  // Belgilar testi (mehmonga ham ochiq, natija saqlanmaydi)
  signsQuiz: "/signs/quiz",
  saved: "/saved",
  mistakes: "/mistakes",
  // Jamoaviy test: kod bilan qo'shilish + mening testlarim, /group-test/<id> — lobby / test / natija
  groupTests: "/group-test",
  groupTest: (id: string) => `/group-test/${id}`,
  // Tariflar va to'lovdan qaytish sahifasi (backend PAYMENT_RETURN_URL, ?orderId= ni o'zi qo'shadi)
  pricing: "/pricing",
  // Kabinet: profil, tarif, statistika, testlar tarixi, to'lovlar
  profile: "/profile",
  // Darslik: darslar ro'yxati (?lesson=2 — tanlangan dars) va mavzuning video darsi
  lessons: (lesson?: number) => (lesson ? `/lessons?lesson=${lesson}` : "/lessons"),
  lesson: (topicSlug: string) => `/lessons/${topicSlug}`,
  // Shpargalka: kartochkalar va bitta kartochka (raqamlar)
  // Video darslar (Max): darslar ro'yxati (?lesson=2) va mavzu videosi
  videos: (lesson?: number) => (lesson ? `/videos?lesson=${lesson}` : "/videos"),
  video: (topicSlug: string) => `/videos/${topicSlug}`,
  cheatSheets: "/cheat-sheets",
  cheatSheet: (slug: string) => `/cheat-sheets/${slug}`,
  paymentResult: (orderId?: number | string) => (orderId ? `/payment/result?orderId=${orderId}` : "/payment/result"),
} as const;

// "/variants" → "/variants" (uzb), "/ru/variants" (ru). "/#topics" → "/ru#topics". "#", "https://..." — o'zgarmaydi
export const localePath = (lang: TestLang, path: string) => {
  if (!path.startsWith("/") || lang === DEFAULT_LANGUAGE) return path;
  return path === "/" || path.startsWith("/#") || path.startsWith("/?") ? `/${lang}${path.slice(1)}` : `/${lang}${path}`;
};

// Brauzerdagi yo'l → til va tilsiz yo'l. "/ru/test/x" → { lang: "ru", path: "/test/x" }, "/test/x" → { lang: "uzb", ... }
export const splitLocale = (pathname: string): { lang: TestLang; path: string } => {
  const [, first = ""] = pathname.split("/");
  const lang = LANGUAGES.find((l) => l === first);
  if (!lang) return { lang: DEFAULT_LANGUAGE, path: pathname || "/" };
  return { lang, path: pathname.slice(lang.length + 1) || "/" };
};

// Token talab qiladigan sahifalar (yo'lning birinchi segmenti): tokensiz kirilsa variantlarga qaytariladi.
// Mehmon testi (/test/guest, /result/guest) bundan mustasno — holati brauzerda.
// saved, mistakes — saqlangan savollar va xatolarim (faqat kirganlarga), payment — to'lov natijasi, profile — kabinet
export const PROTECTED_SEGMENTS = ["test", "result", "saved", "mistakes", "payment", "profile", "stats", "review"];

// Faqat ichki sahifasi himoyalangan: /group-test (kod kiritish) mehmonga kirish taklifini o'zi ko'rsatadi,
// /group-test/<id> — tokensiz kirilsa variantlarga qaytariladi
export const PROTECTED_DETAIL_SEGMENTS = ["group-test"];

// pathname til prefiksi bilan ham bo'lishi mumkin
export const isProtectedPath = (pathname: string) => {
  const [, first = "", second = ""] = splitLocale(pathname).path.split("/");
  if (PROTECTED_DETAIL_SEGMENTS.includes(first)) return second !== "";
  return PROTECTED_SEGMENTS.includes(first) && second !== GUEST_ID;
};

// Kirishdan keyin qaytish manzili (?next=, returnTo): faqat shu saytdagi yo'l. "//evil.com", "/\evil.com",
// "%5Cevil.com", "javascript:" va boshqaruv belgilari rad etiladi. Natija — pathname + search + hash (originsiz)
export const safeInternalPath = (value: string | null | undefined): string | null => {
  if (!value || typeof window === "undefined") return null;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (/[\\\u0000-\u001f\u007f]/.test(value) || /[\\\u0000-\u001f\u007f]/.test(decoded)) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/") || url.pathname.startsWith("//")) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
};

// /login, /ru/login ...
export const isLoginPath = (pathname: string) => splitLocale(pathname).path === ROUTES.login;

// Tarixdagi urinish havolasi: jamoaviy test o'z sahifasida, qolganlari — natija yoki davom ettirish
export const attemptHref = (a: { id: string; source: AttemptSource; status: AttemptStatus; groupTestId?: string | null }) => {
  if (a.source === "group") return a.groupTestId ? ROUTES.groupTest(a.groupTestId) : ROUTES.groupTests;
  return a.status === "finished" ? ROUTES.result(a.id) : ROUTES.test(a.id);
};
