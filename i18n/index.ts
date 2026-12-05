import i18next, { createInstance, type InitOptions, type ResourceLanguage } from "i18next";
import { initReactI18next } from "react-i18next";
import type { TestLang } from "@/@types";

import { DEFAULT_LANGUAGE, LANGUAGES } from "@/lib/constants";

// Bitta tilning tarjimalari (locales/*.json). Brauzer bundle'iga JSON fayllar kirmaydi: server root layout'da
// (app/[lang]/layout) faqat joriy tilni i18n/server.ts dan olib provider'ga beradi
export type I18nMessages = ResourceLanguage;

// Ilova tili = backend'dagi test tili (uzb | uzc | ru): interfeys va API'dagi ?lang= bir xil. Til URL'dan olinadi
export { DEFAULT_LANGUAGE, LANGUAGES };

// i18next va <html lang> uchun BCP 47 kodlari ("uzc" haqiqiy til kodi emas — Intl uni tanimaydi)
export const LOCALE_CODES: Record<TestLang, string> = {
  uzb: "uz-Latn",
  uzc: "uz-Cyrl",
  ru: "ru",
  kk: "kk",
};

export const toLanguage = (value: string | undefined | null): TestLang => {
  if (LANGUAGES.includes(value as TestLang)) return value as TestLang;
  const found = LANGUAGES.find((l) => LOCALE_CODES[l] === value);
  return found ?? DEFAULT_LANGUAGE;
};

// resources — berilgan tillar (serverda hammasi, brauzerda faqat joriysi)
const options = (lang: TestLang, resources: InitOptions["resources"]): InitOptions => ({
  resources,
  lng: LOCALE_CODES[lang],
  // Qozoqcha matn topilmasa ruschasi (qozoq foydalanuvchiga tushunarliroq), qolganlarga o'zbekchasi.
  // Brauzerda zaxira til yuklanmaydi — barcha tillarda kalitlar to'liq (SSR ham shu bitta til bilan chiziladi)
  fallbackLng: { [LOCALE_CODES.kk]: [LOCALE_CODES.ru], default: [LOCALE_CODES[DEFAULT_LANGUAGE]] },
  supportedLngs: Object.values(LOCALE_CODES),
  load: "currentOnly",
  interpolation: { escapeValue: false },
  // Tarjimalar tayyor holda beriladi (backend yo'q) — init sinxron
  initAsync: false,
});

// Brauzerdagi yagona instance: notify, getErrorMessage va request funksiyalari ham shuni ishlatadi.
// Tarjimalarni provider (useI18nMessages) birinchi renderdan oldin qo'shadi
i18next.use(initReactI18next).init(options(DEFAULT_LANGUAGE, {}));

// Berilgan til tarjimalari bilan alohida instance (serverda har bir so'rovga — tillar aralashmaydi)
export const createI18n = (lang: TestLang, messages: I18nMessages) => {
  const instance = createInstance();
  // resources formati: { til: { namespace: tarjimalar } } — brauzerdagi addResourceBundle(..., "translation") bilan bir xil
  instance.use(initReactI18next).init(options(lang, { [LOCALE_CODES[lang]]: { translation: messages } }));
  return instance;
};

// Brauzer: serverdan kelgan joriy til tarjimalari yagona instance'ga qo'shiladi va til o'rnatiladi (sinxron)
export const applyI18nMessages = (lang: TestLang, messages: I18nMessages) => {
  const code = LOCALE_CODES[lang];
  if (!i18next.hasResourceBundle(code, "translation")) {
    i18next.addResourceBundle(code, "translation", messages, true, true);
  }
  if (i18next.language !== code) i18next.changeLanguage(code);
  return i18next;
};

// Hook'dan tashqarida joriy til (API so'rovlari uchun)
export const currentLang = () => toLanguage(i18next.language);

export default i18next;
