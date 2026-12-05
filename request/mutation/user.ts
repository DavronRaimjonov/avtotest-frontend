"use client";

import { type InfiniteData, type QueryClient, type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Paginated, ReportBody, UpdateMeBody, User } from "@/@types";
import { notify, notifyApiError } from "@/generics/notification";
import i18next from "@/i18n";
import { getErrorCode } from "@/lib/helpers";
import { QUERY_KEYS } from "@/lib/query-keys";
import { addBookmark, deleteMistake, reportQuestion, removeBookmark, unlinkTelegram, updateMe } from "../user";

// "Saqlash" — belgi darhol almashadi, xato bo'lsa qaytariladi
export const useToggleBookmarkMutation = () => {
  const queryClient = useQueryClient();
  const key = QUERY_KEYS.bookmarkIds;
  return useMutation({
    mutationKey: ["me", "bookmarks", "toggle"],
    mutationFn: ({ questionId, saved }: { questionId: number; saved: boolean }) =>
      saved ? removeBookmark(questionId) : addBookmark(questionId),
    onMutate: async ({ questionId, saved }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<number[]>(key);
      queryClient.setQueryData<number[]>(key, (ids = []) =>
        saved ? ids.filter((id) => id !== questionId) : [...ids, questionId],
      );
      return { prev };
    },
    onSuccess: (_d, { saved }) => notify(i18next.t(saved ? "notify.bookmarkRemoved" : "notify.bookmarkAdded"), "info"),
    onError: (error, _v, ctx) => {
      queryClient.setQueryData(key, ctx?.prev);
      notifyApiError(error);
    },
    // /saved ro'yxati keyingi ochilishda yangisini oladi
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.bookmarkLists }),
  });
};

type Pages = InfiniteData<Paginated<{ id: number }>>;
type Snapshot = [QueryKey, unknown][];

// Ro'yxatdan (barcha tillardagi keshdan) savolni olib tashlaydi va total'ni kamaytiradi
const dropFromLists = async (queryClient: QueryClient, prefix: QueryKey, questionId: number): Promise<Snapshot> => {
  await queryClient.cancelQueries({ queryKey: prefix });
  const snapshot = queryClient.getQueriesData({ queryKey: prefix });
  queryClient.setQueriesData<Pages>({ queryKey: prefix }, (data) => {
    if (!data?.pages) return data;
    const had = data.pages.some((p) => p.items.some((i) => i.id === questionId));
    if (!had) return data;
    return {
      ...data,
      pages: data.pages.map((p) => ({
        ...p,
        items: p.items.filter((i) => i.id !== questionId),
        total: Math.max(0, p.total - 1),
      })),
    };
  });
  return snapshot;
};

const restore = (queryClient: QueryClient, snapshot?: Snapshot) =>
  snapshot?.forEach(([key, data]) => queryClient.setQueryData(key, data));

// /saved: karta darhol yo'qoladi; test ekranidagi "Saqlash" belgisi ham o'chadi. Xato bo'lsa qaytariladi
export const useRemoveBookmarkMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["me", "bookmarks", "remove"],
    mutationFn: (questionId: number) => removeBookmark(questionId),
    onMutate: async (questionId) => {
      const lists = await dropFromLists(queryClient, QUERY_KEYS.bookmarkLists, questionId);
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.bookmarkIds });
      const ids = queryClient.getQueryData<number[]>(QUERY_KEYS.bookmarkIds);
      if (ids) queryClient.setQueryData<number[]>(QUERY_KEYS.bookmarkIds, ids.filter((id) => id !== questionId));
      return { lists, ids };
    },
    onSuccess: () => notify(i18next.t("notify.bookmarkRemoved"), "info"),
    onError: (error, _id, ctx) => {
      restore(queryClient, ctx?.lists);
      if (ctx?.ids) queryClient.setQueryData(QUERY_KEYS.bookmarkIds, ctx.ids);
      notifyApiError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats }),
  });
};

// /mistakes: karta darhol yo'qoladi, xato bo'lsa qaytariladi
export const useRemoveMistakeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["me", "mistakes", "remove"],
    mutationFn: (questionId: number) => deleteMistake(questionId),
    onMutate: async (questionId) => ({
      lists: await dropFromLists(queryClient, QUERY_KEYS.mistakeLists, questionId),
    }),
    onSuccess: () => notify(i18next.t("notify.mistakeRemoved"), "info"),
    onError: (error, _id, ctx) => {
      restore(queryClient, ctx?.lists);
      notifyApiError(error);
    },
    // Takrorlash kartasidagi raqamlar ham o'zgaradi
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.review });
    },
  });
};

export const useReportMutation = () =>
  useMutation({
    mutationKey: ["questions", "report"],
    mutationFn: ({ questionId, body }: { questionId: number; body: ReportBody }) =>
      reportQuestion(questionId, body),
    onSuccess: () => notify(i18next.t("notify.reportSent")),
    // VALIDATION_ERROR, TOO_MANY_REQUESTS
    onError: notifyApiError,
  });

// Profil: ism va familiyani saqlash. Javobdagi foydalanuvchi keshga yoziladi (header, menyu darhol yangilanadi)
export const useUpdateMeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["me", "update"],
    mutationFn: (body: UpdateMeBody) => updateMe(body),
    onSuccess: (me) => {
      queryClient.setQueryData(QUERY_KEYS.me, me);
      notify(i18next.t("profile.saved"));
    },
    onError: notifyApiError,
  });
};

// Profil: Telegram'ni uzish. LAST_LOGIN_METHOD — boshqa kirish usuli yo'q (avval parol yoki Google)
export const useUnlinkTelegramMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["me", "telegram", "unlink"],
    mutationFn: unlinkTelegram,
    onSuccess: () => {
      queryClient.setQueryData<User>(QUERY_KEYS.me, (me) =>
        me ? { ...me, hasTelegram: false, telegramUsername: null } : me,
      );
      notify(i18next.t("profile.telegram.unlinked"), "info");
    },
    onError: notifyApiError,
  });
};

type SettingsBody = Pick<UpdateMeBody, "examDate" | "reminderEnabled" | "reminderHour">;

// Profil: imtihon sanasi va Telegram eslatmasi (API-app.md 2.6.4). Qiymat darhol ko'rinadi, xato bo'lsa qaytariladi;
// javobdagi foydalanuvchi keshga yoziladi, kunlik reja (bosh panel) qayta so'raladi.
// Xatolar: INVALID_EXAM_DATE, TELEGRAM_NOT_LINKED — toast (matni errors.* da)
export const useUpdateSettingsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["me", "settings"],
    mutationFn: (body: SettingsBody) => updateMe(body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.me, exact: true });
      const prev = queryClient.getQueryData<User>(QUERY_KEYS.me);
      if (prev) queryClient.setQueryData<User>(QUERY_KEYS.me, { ...prev, ...body });
      return { prev };
    },
    onSuccess: (me, body) => {
      queryClient.setQueryData(QUERY_KEYS.me, me);
      const key =
        "examDate" in body
          ? body.examDate ? "plan.dateSaved" : "plan.dateCleared"
          : "reminderEnabled" in body
            ? body.reminderEnabled ? "profile.reminderOn" : "profile.reminderOff"
            : "profile.saved";
      notify(i18next.t(key));
    },
    onError: (error, _body, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(QUERY_KEYS.me, ctx.prev);
      // Telegram boshqa joyda uzilgan — profil "Telegram'ni ulang" holatiga o'tadi
      if ((getErrorCode(error) as string | undefined) === "TELEGRAM_NOT_LINKED") {
        queryClient.setQueryData<User>(QUERY_KEYS.me, (me) => (me ? { ...me, hasTelegram: false, reminderEnabled: false } : me));
      }
      notifyApiError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plan }),
  });
};
