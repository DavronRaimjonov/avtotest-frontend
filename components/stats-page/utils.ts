import type { TFunction } from "i18next";

// Kunlik statistika yordamchilari (sanalar Toshkent kuni "2026-11-20" — vaqt mintaqasiga o'girilmaydi)

// "2026-11-20" → "20.11" / "20.11.2026"
export const shortDate = (key: string) => key.split("-").slice(1).reverse().join(".");
export const longDate = (key: string) => key.split("-").reverse().join(".");

// Hafta kuni: 1 dushanba … 7 yakshanba
export const weekdayOf = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1;
};

export const weekdayName = (t: TFunction, day: number) => t(`statsPage.weekday.${day}`);

export const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v}%`);

// "1 soat 30 daq" yoki "45 daq"
export const duration = (t: TFunction, sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? t("profile.time", { h, m }) : t("statsPage.minutes", { count: m });
};

export const formatNumber = (n: number) => new Intl.NumberFormat("ru-RU").format(n);
