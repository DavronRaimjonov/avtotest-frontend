"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import type { MySchool } from "@/@types";
import { refetchAccess } from "@/hooks/useAccess";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getMySchool, joinSchool } from "@/request/school";
import { useAuthStore } from "@/store/auth.store";

// "me" prefiksi bilan: chiqishda boshqa kabinet keshlari qatori tozalanadi
export const SCHOOL_KEY = ["me", "school"] as const;

// Markaz bo'limi faqat web'da: Telegram Mini App ichida ko'rsatilmaydi (API-app 2.10)
export const useSchoolEnabled = () => {
  const hasSession = useAuthStore((s) => s.hasSession);
  const miniApp = useAuthStore((s) => s.miniApp);
  return hasSession && !miniApp;
};

export const useSchoolQuery = () => {
  const enabled = useSchoolEnabled();
  const query = useQuery({ queryKey: SCHOOL_KEY, queryFn: getMySchool, enabled, staleTime: 5 * 60_000 });
  useRememberSchool(query.data);
  return { ...query, enabled };
};

// Kod bilan qo'shilish: markaz Pro imkoniyatlarini ochadi — tarif va takrorlash keshi yangilanadi
export const useJoinSchoolMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["me", "school", "join"],
    mutationFn: (code: string) => joinSchool(code.trim().toUpperCase()),
    onSuccess: (school) => {
      queryClient.setQueryData<MySchool | null>(SCHOOL_KEY, school);
      refetchAccess();
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.review });
    },
  });
};

// "Markaz orqali kirish tugadi": backend tugagan markazni qaytarmaydi (null), shuning uchun oxirgi markaz
// shu brauzerda eslab qolinadi. Avval markazda bo'lgan, endi null — banner; "Yopish" bilan unutiladi
const LAST_SCHOOL_KEY = "last_school";
const listeners = new Set<() => void>();

const readLast = () => {
  try {
    return localStorage.getItem(LAST_SCHOOL_KEY);
  } catch {
    return null;
  }
};

const writeLast = (value: string | null) => {
  try {
    if (value) localStorage.setItem(LAST_SCHOOL_KEY, value);
    else localStorage.removeItem(LAST_SCHOOL_KEY);
  } catch {}
  listeners.forEach((cb) => cb());
};

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

const useRememberSchool = (school: MySchool | null | undefined) => {
  const name = school?.school?.name;
  useEffect(() => {
    if (name) writeLast(name);
  }, [name]);
};

// Markaz nomi — tugagan bo'lsa (hozir markazda emas), aks holda null
export const useEndedSchool = () => {
  const { data, isSuccess, enabled } = useSchoolQuery();
  const last = useSyncExternalStore(subscribe, readLast, () => null);
  const ended = enabled && isSuccess && data === null && last ? last : null;
  return { ended, dismiss: () => writeLast(null) };
};
