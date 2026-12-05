import "server-only";
import type { TestLang } from "@/@types";
import { createI18n, type I18nMessages } from ".";
import kk from "./locales/kk.json";
import ru from "./locales/ru.json";
import uzb from "./locales/uzb.json";
import uzc from "./locales/uzc.json";

// Faqat server (metadata, root layout): barcha tillar shu yerda. Client komponentlar bu faylni import qilmasin —
// aks holda ~390KB tarjima brauzer bundle'iga tushadi ("server-only" buni build'da to'xtatadi)
const MESSAGES: Record<TestLang, I18nMessages> = { uzb, uzc, ru, kk };

export const getI18nMessages = (lang: TestLang) => MESSAGES[lang];

// Serverda har bir so'rovga alohida instance — foydalanuvchilar tillari aralashmaydi
export const createServerI18n = (lang: TestLang) => createI18n(lang, MESSAGES[lang]);
