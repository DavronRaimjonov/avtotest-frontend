import type { TFunction } from "i18next";
import type { AttemptBase } from "@/@types";
import { dayDiff, formatClock, formatDate } from "@/lib/helpers";

// Bosh panel va statistika uchun umumiy yordamchilar

// "Oxirgi natijalar" — oxirgi 20 ta testdan yakunlanganlari; "Davom ettiring" — API-app.md 2.5: limit=5
export const RECENT_ATTEMPTS = { page: 1, limit: 20 } as const;
export const CONTINUE_ATTEMPTS = { page: 1, limit: 5 } as const;

// Mahalliy kun: "2026-11-25"
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Natija foiziga qarab rang: o'tish balidan yuqori — yashil, yaqin — sariq/to'q sariq, past — qizil
export const percentTone = (value: number, pass: number) => {
  if (value >= pass) return { bar: "bg-ok", text: "text-ok-text", pill: "bg-ok-bg text-ok-text", dot: "bg-ok" };
  if (value >= pass - 15) return { bar: "bg-accent", text: "text-tint-yellow-fg", pill: "bg-tint-yellow text-tint-yellow-fg", dot: "bg-accent" };
  if (value >= pass - 30) return { bar: "bg-warn", text: "text-warn-text", pill: "bg-warn-bg text-warn-text", dot: "bg-warn" };
  return { bar: "bg-bad", text: "text-bad-text", pill: "bg-bad-bg text-bad-text", dot: "bg-bad" };
};

// Test nomi: "Variant 12", "Tasodifiy 50", "Real imtihon", "Aqlli takrorlash"...
export const attemptLabel = (t: TFunction, a: Pick<AttemptBase, "variant" | "source" | "questionCount">) => {
  if (a.variant) return t("source.variant", { number: a.variant.number });
  if (a.source === "random") return t("dash.randomN", { count: a.questionCount });
  if (a.source === "review") return t("reviewPage.title");
  if (a.source === "marathon") return t("marathon.title");
  return t(`source.${a.source}`);
};

// "bugun 21:40" · "kecha 21:40" · "18.11.2026"
export const whenLabel = (t: TFunction, iso: string) => {
  const d = dayDiff(iso);
  if (d === 0) return t("dash.today", { time: formatClock(iso) });
  if (d === -1) return t("dash.yesterday", { time: formatClock(iso) });
  return formatDate(iso);
};
