import type { DailyStats, HardQuestions, Marathon, SignQuiz, SignQuizType, StatsPeriod, StudyPlan, TestLang } from "@/@types";
import { request } from ".";

// Statistika 7/14/30 kun, 35 — faollik kalendari (API-app.md 2.6): kunlar Toshkent vaqti bo'yicha, bo'sh kunlar ham 0 bilan
export const getDailyStats = (days: StatsPeriod) =>
  request.get<DailyStats>("/landing/me/stats/daily", { params: { days } }).then((r) => r.data);

// Qiyin savollar ro'yxati (100 tagacha) va shaxsiy progress. Filtr frontendda — limit=100 bilan bir marta olinadi
export const getHardQuestions = (lang: TestLang) =>
  request
    .get<HardQuestions>("/landing/me/hard-questions", { params: { page: 1, limit: 100, lang } })
    .then((r) => r.data);

// Imtihon sanasi, kunlik reja va Telegram eslatma (2.6.4). Sozlash — PATCH /me
export const getStudyPlan = () => request.get<StudyPlan>("/landing/me/plan").then((r) => r.data);

// Belgilar testi (2.7, tokensiz): hech narsa saqlanmaydi, javob correctId bilan frontendda tekshiriladi
export const getSignsQuiz = (params: { count: number; type: SignQuizType; group?: string; lang: TestLang }) =>
  request
    .get<SignQuiz>("/landing/signs/quiz", { params: { ...params, group: params.group || undefined } })
    .then((r) => r.data);

// Marafon (2.6): progress va tugallanmagan bo'lak. Mehmonga yo'q
export const getMarathon = () => request.get<Marathon>("/landing/me/marathon").then((r) => r.data);
