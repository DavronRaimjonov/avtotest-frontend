import type { AttemptBase, Variant } from "@/@types";
import { PASS_PERCENT } from "@/lib/constants";

// Variant kartasi holati: qulf (mehmon), tugallanmagan, o'tdi (90%+), past, yangi
export type VariantState = "locked" | "unfinished" | "passed" | "failed" | "new";

export type Filter = "all" | "unsolved" | "failed" | "passed";
export const FILTERS: Filter[] = ["all", "unsolved", "failed", "passed"];

// Tugallanmagan test shu variant bo'yicha: GET /variants → inProgress (yoki eski backendda /attempts dan)
export type Unfinished = {
  attemptId: string;
  // noma'lum bo'lsa null ("davom" yozuvi)
  answeredCount: number | null;
};

export const variantState = (v: Variant, unfinished?: Unfinished): VariantState => {
  if (v.requiresLogin) return "locked";
  if (unfinished) return "unfinished";
  if (!v.result) return "new";
  return v.result.passed ? "passed" : "failed";
};

export const matchesFilter = (v: Variant, f: Filter) =>
  f === "all" ||
  (f === "unsolved" && !v.result) ||
  (f === "failed" && !!v.result && !v.result.passed) ||
  (f === "passed" && !!v.result?.passed);

// Eski /attempts ro'yxatidagi test: answeredCount bo'lmasa to'g'ri + xato, noma'lum bo'lsa null
export const answeredOf = (a: AttemptBase) =>
  a.answeredCount ?? (a.correctCount != null && a.wrongCount != null ? a.correctCount + a.wrongCount : null);

// Imtihon rejimidagi xatolar chegarasi: savollar − ceil(savollar × 90%). 20 → 2, 10 → 1
export const maxMistakesOf = (questionCount: number, passPercent = PASS_PERCENT) =>
  questionCount - Math.ceil((questionCount * passPercent) / 100);
