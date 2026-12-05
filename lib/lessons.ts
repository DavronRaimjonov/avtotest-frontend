import type { Topic } from "@/@types";

// YHQ darslik (🕓 rejada): rasmiy matn API'si hali yo'q — boblar mavjud mavzulardan (GET /topics) tuziladi.
// Tartib — YHQ boblari bo'yicha (mavzu slug'lari). Bu yerda yo'q yangi mavzu oxiriga qo'shiladi.
// Rasmiy matn joylanganda backenddan keladigan boblar ro'yxati bilan almashtiriladi
export const CHAPTER_ORDER: string[] = [
  "umumiy-qoidalar",
  "haydovchi-majburiyatlari",
  "maxsus-signallar",
  "piyodalar",
  "svetofor",
  "yol-belgilari",
  "yol-chiziqlari",
  "tezlik",
  "quvib-otish",
  "toxtash",
  "chorrahalar",
  "temir-yol",
  "yoritish",
  "tashish",
  "nosozliklar",
  "tibbiy-yordam",
  "javobgarlik",
];

export interface Chapter {
  // 1 dan boshlab — ekranda "8. To'xtash va to'xtab turish"
  number: number;
  topic: Topic;
}

export const buildChapters = (topics: Topic[]): Chapter[] => {
  const rank = new Map(CHAPTER_ORDER.map((slug, i) => [slug, i]));
  return [...topics]
    .sort((a, b) => (rank.get(a.slug) ?? Infinity) - (rank.get(b.slug) ?? Infinity))
    .map((topic, i) => ({ number: i + 1, topic }));
};
