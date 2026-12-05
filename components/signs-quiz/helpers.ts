import type { SignGroup, SignQuizItem, SignQuizType } from "@/@types";
import { ROUTES } from "@/lib/routes";

export const QUIZ_COUNTS = [10, 20, 30] as const;
export type QuizCount = (typeof QUIZ_COUNTS)[number];
export const QUIZ_TYPES: SignQuizType[] = ["image", "name", "mixed"];

// group — kategoriya slug'i (bo'sh — barcha belgilar)
export type QuizSettings = { count: QuizCount; type: SignQuizType; group: string };

// item.index → tanlangan variant id
export type QuizAnswers = Record<number, number>;

// /signs/quiz yoki /signs/quiz?group=<slug>
export const signsQuizHref = (group?: string) =>
  group ? `${ROUTES.signsQuiz}?group=${encodeURIComponent(group)}` : ROUTES.signsQuiz;

// ?group= slug yoki id bo'lishi mumkin → slug. Guruhlar hali yuklanmagan bo'lsa — o'zgarishsiz (API ikkalasini qabul qiladi)
export const resolveGroup = (group: string, groups: SignGroup[] | undefined) => {
  if (!group || !groups) return { group, missing: false };
  const found = groups.find((g) => g.slug === group || String(g.id) === group);
  return found ? { group: found.slug, missing: false } : { group: "", missing: true };
};

export const isCorrect = (item: SignQuizItem, answers: QuizAnswers) => answers[item.index] === item.correctId;

// Javobdagi belgi sahifasi: kategoriya slug'i guruhlar ro'yxatidan topiladi, topilmasa havola ko'rsatilmaydi
export const signHref = (groupId: number, slug: string, groups: SignGroup[] | undefined) => {
  const group = groups?.find((g) => g.id === groupId)?.slug;
  return group && slug ? ROUTES.sign(group, slug) : null;
};
