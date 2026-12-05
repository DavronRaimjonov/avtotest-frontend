import type { MyAccess, Plan, PlanFeature } from "@/@types";

// 65000 → "65 000" (valyuta alohida chiziladi: katta raqam + kichik "so'm")
export const priceNumber = (amount: number) => new Intl.NumberFormat("ru-RU").format(amount).replace(/\s/g, " ");

// Tarif nomi: planTitle yoki kodi ("pro" → "Pro")
export const planName = (p: { planCode: string; planTitle: string | null }) =>
  p.planTitle ?? p.planCode.charAt(0).toUpperCase() + p.planCode.slice(1);

// Shu tarif hozirgi imkoniyatlarni to'liq qoplaydimi va undan kengmi (kengroq tarif darhol boshlanadi)
const isWider = (plan: Plan, features: PlanFeature[]) =>
  features.every((f) => plan.features.includes(f)) && plan.features.some((f) => !features.includes(f));

// Sotib olingan davr qachon tugaydi: bir xil yoki torroq tarif faol davr ketidan, kengrog'i — darhol (API-app 2.8.1)
export const purchaseEndsAt = (plan: Plan, access: MyAccess | undefined) => {
  const until = access?.accessUntil ?? access?.current?.expiresAt ?? null;
  const startsAt = until && !isWider(plan, access?.features ?? []) ? new Date(until) : new Date();
  return new Date(startsAt.getTime() + plan.durationDays * 86_400_000).toISOString();
};

// Arzonidan qimmatiga
export const byPrice = (plans: Plan[]) => [...plans].sort((a, b) => a.priceUzs - b.priceUzs);
