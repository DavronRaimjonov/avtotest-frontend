"use client";

import { useSyncExternalStore } from "react";
import { useAttemptsQuery } from "@/hooks/useQuery";
import { hasAuthTokens } from "@/request/token";
import { useAuthStore } from "@/store/auth.store";
import { CONTINUE_ATTEMPTS, RECENT_ATTEMPTS } from "./utils";

const noop = () => () => {};

// Sessiya holati: null — hali noma'lum (server va birinchi render), shunda mehmon ko'rinishi "miltillamaydi".
// Store'dagi hasSession provider effektida o'rnatiladi, shuning uchun cookie ham tekshiriladi
export const useSessionState = (): boolean | null => {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const hasSession = useAuthStore((s) => s.hasSession);
  if (!mounted) return null;
  return hasSession || hasAuthTokens();
};

// Oxirgi testlar (bosh panel "Oxirgi natijalar")
export const useRecentAttempts = () => useAttemptsQuery(RECENT_ATTEMPTS);

// "Davom ettiring": GET /attempts?limit=5 dan birinchi tugallanmagan test (jamoaviy testdan tashqari —
// u o'z sahifasida davom etadi). Yo'q bo'lsa attempt: null
export const useContinueAttempt = () => {
  const hasSession = useAuthStore((s) => s.hasSession);
  const { data, isPending } = useAttemptsQuery(CONTINUE_ATTEMPTS);
  const attempt = data?.items.find((a) => a.status === "in_progress" && a.source !== "group") ?? null;
  return { attempt, isPending: !hasSession || isPending };
};
