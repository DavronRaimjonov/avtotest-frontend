import "server-only";
import { cacheLife } from "next/cache";
import type { CheatSheet, CheatSheetCard, SignDetail, SignGroup, SignGroupDetail, TestLang } from "@/@types";
import { API_URL } from "./constants";

// Serverda (generateMetadata) tokensiz ommaviy ma'lumot. Natija keshlanadi (bir soat), xato keshlanmaydi —
// chaqiruvchi xatoni ushlab umumiy sarlavhaga qaytadi
const METADATA_FETCH_TIMEOUT_MS = 5_000;

const getPublic = async <T>(path: string, lang: TestLang): Promise<T> => {
  "use cache";
  cacheLife("hours");
  const url = new URL(`${API_URL}${path}`);
  url.searchParams.set("lang", lang);
  const res = await fetch(url, { signal: AbortSignal.timeout(METADATA_FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return (await res.json()) as T;
};

export const fetchSign = (slug: string, lang: TestLang) =>
  getPublic<SignDetail>(`/landing/signs/${encodeURIComponent(slug)}`, lang);

export const fetchSignGroup = (slug: string, lang: TestLang) =>
  getPublic<SignGroupDetail>(`/landing/signs/groups/${encodeURIComponent(slug)}`, lang);

export const fetchCheatSheet = (slug: string, lang: TestLang) =>
  getPublic<CheatSheet>(`/landing/cheat-sheets/${encodeURIComponent(slug)}`, lang);

// Ro'yxatlar: sahifalarni serverda to'ldirish (SEO) va sitemap uchun
export const fetchSignGroups = (lang: TestLang) => getPublic<SignGroup[]>("/landing/signs/groups", lang);

export const fetchCheatSheets = (lang: TestLang) => getPublic<CheatSheetCard[]>("/landing/cheat-sheets", lang);

// Meta description uchun: qisqa, bir qatorli matn
export const toDescription = (text: string | null | undefined, max = 160) => {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};
