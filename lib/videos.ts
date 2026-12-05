import type { Topic } from "@/@types";

// Video darslar: backendda video API'si hali yo'q (API-app.md: videos — Max, "Tez kunda") — darslar mavjud
// mavzulardan (GET /topics) tuziladi. Har bir dars — mavzu slug'lari (tartib bilan). Bu yerda yo'q yangi mavzu
// oxirgi darsga qo'shiladi. Videolar tayyor bo'lganda backenddan keladigan ro'yxat bilan almashtiriladi
export const VIDEO_LESSON_TOPICS: string[][] = [
  ["umumiy-qoidalar", "haydovchi-majburiyatlari"],
  ["svetofor", "yol-belgilari", "yol-chiziqlari"],
  ["tezlik", "quvib-otish", "chorrahalar"],
  ["piyodalar", "temir-yol", "toxtash"],
  ["yoritish", "tashish", "nosozliklar"],
  ["tibbiy-yordam", "javobgarlik"],
];

// Tarifsiz ham ochiq: birinchi darsning birinchi mavzusi (namuna). Qolgani "videos" imkoniyati bilan
export const FREE_VIDEO_TOPIC = VIDEO_LESSON_TOPICS[0][0];

export interface VideoLesson {
  number: number;
  topics: Topic[];
}

export const buildVideoLessons = (topics: Topic[]): VideoLesson[] => {
  const bySlug = new Map(topics.map((t) => [t.slug, t]));
  const used = new Set<string>();
  const lessons = VIDEO_LESSON_TOPICS.map((slugs) =>
    slugs.flatMap((slug) => {
      const topic = bySlug.get(slug);
      if (!topic) return [];
      used.add(slug);
      return [topic];
    }),
  );
  const rest = topics.filter((t) => !used.has(t.slug));
  if (rest.length) lessons.push(rest);
  return lessons.filter((l) => l.length).map((l, i) => ({ number: i + 1, topics: l }));
};
