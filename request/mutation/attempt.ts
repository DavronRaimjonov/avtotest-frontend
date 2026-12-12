"use client";

import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/hooks/useRouter";
import { isAxiosError } from "axios";
import type { AnswerBody, ApiError, Attempt, AttemptSource, GuestSource, PlanFeature, StartAttemptBody } from "@/@types";
import { notify, notifyApiError, notifyError } from "@/generics/notification";
import i18next, { currentLang } from "@/i18n";
import { FINISH_DELAY_MS, GUEST_ID } from "@/lib/constants";
import { getErrorCode, rateLimitMessage } from "@/lib/helpers";
import { QUERY_KEYS } from "@/lib/query-keys";
import { ROUTES } from "@/lib/routes";
import { tgHaptic } from "@/lib/telegram";
import { fetchAccess } from "@/hooks/useAccess";
import { currentGuestLimits, guestLoginReason, guestNeedsLogin } from "@/hooks/useGuestLimits";
import { useAuthStore } from "@/store/auth.store";
import { requireLogin, type LoginReason } from "@/store/login-required.store";
import { useGuestStore } from "@/store/guest.store";
import { usePaywallStore } from "@/store/paywall.store";
import { answerAttempt, finishAttempt, startAttempt } from "../attempt";
import { checkGuestAnswer, getGuestResult, startGuestTest } from "../guest";

// Tarif bilan ochiladigan test manbalari: boshlashdan oldin imkoniyat tekshiriladi (yo'q bo'lsa paywall)
const PAID_SOURCES: Partial<Record<AttemptSource, PlanFeature>> = {
  exam: "final_exam",
  review: "smart_review",
};

// 429: test boshlash cheklovi (kirgan — 20/daqiqa, mehmon — 20/daqiqa IP bo'yicha) — umumiy xato emas, tushunarli matn
const notifyStartError = (error: unknown) => {
  if (getErrorCode(error) === "TOO_MANY_REQUESTS") notifyError(rateLimitMessage(error, "test.startRateLimited"));
  else notifyApiError(error);
};

// Testni boshlash. Kirgan — /attempts (saqlanadi), mehmon — /guest/tests (saqlanmaydi).
// Mehmon faqat 1–3-variant va 20 savolgacha tasodifiy test ishlaydi (hooks/useGuestLimits): qolganida "Kirish kerak"
// oynasi (store/login-required.store) ochiladi, kirgach test o'zi boshlanadi. Server baribir 401 LOGIN_REQUIRED qaytarsa ham shunday.
// Yakuniy test (exam) va aqlli takrorlash (review) — faqat tarif bilan: mehmonga avval kirish, tarifsizga paywall.
// Kesh eskirgan bo'lsa server 403 PREMIUM_REQUIRED qaytaradi — paywall request/index.ts da ochiladi
export const useStartAttempt = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const server = useMutation({
    mutationKey: ["attempts", "start"],
    mutationFn: (body: StartAttemptBody) => startAttempt(body),
    onSuccess: (attempt) => {
      queryClient.setQueryData(QUERY_KEYS.attempt(attempt.id), attempt);
      router.push(ROUTES.test(attempt.id));
    },
    // NO_QUESTIONS (masalan, xatolar ro'yxati bo'sh), NOT_FOUND, TOO_MANY_REQUESTS
    onError: notifyStartError,
  });

  const guest = useMutation({
    mutationKey: ["guest", "start"],
    mutationFn: (body: StartAttemptBody) => startGuestTest(body),
    onSuccess: (test) => {
      useGuestStore.getState().begin(test);
      router.push(ROUTES.test(GUEST_ID));
    },
    // Cheklovdan oshdi (masalan, keshdagi requiresLogin eskirgan): sababi aytiladi va kirish oynasi ochiladi
    onError: (error, body) => {
      if (isAxiosError<ApiError>(error) && error.response?.data?.code === "LOGIN_REQUIRED") {
        const reason = error.response.data.params?.reason as LoginReason | undefined;
        requireLogin(reason ?? guestLoginReason(body), () => start(body));
        return;
      }
      notifyStartError(error);
    },
  });

  // requiresLogin — variant kartasidagi backend belgisi (mehmonda 4-variantdan boshlab true)
  const start = (body: StartAttemptBody, opts: { requiresLogin?: boolean } = {}) => {
    // Test tili — joriy ilova tili (berilmagan bo'lsa)
    const withLang = { ...body, lang: body.lang ?? currentLang() };
    const { hasSession } = useAuthStore.getState();
    const feature = PAID_SOURCES[body.source];
    if (feature) {
      const startPaid = async () => {
        const access = await fetchAccess().catch(() => null);
        if (access && !access.features.includes(feature)) {
          usePaywallStore.getState().openPaywall(feature);
          return;
        }
        server.mutate(withLang);
      };
      if (hasSession) startPaid();
      else requireLogin(guestLoginReason(body), startPaid);
      return;
    }
    if (hasSession) server.mutate(withLang);
    else if (guestNeedsLogin(body, currentGuestLimits(), opts.requiresLogin))
      requireLogin(guestLoginReason(body), () => server.mutate(withLang));
    else guest.mutate({ ...withLang, source: body.source as GuestSource });
  };

  return {
    start,
    isPending: server.isPending || guest.isPending,
    variables: server.variables ?? guest.variables,
  };
};

const patchAttempt = (attempt: Attempt, questionId: number, patch: Partial<Attempt["questions"][number]>) => {
  const questions = attempt.questions.map((q) => (q.id === questionId ? { ...q, ...patch } : q));
  return {
    ...attempt,
    questions,
    answeredCount: questions.filter((q) => q.myAnswerId !== null).length,
  };
};

// Javoblar ketma-ket tez yuborilsa, javoblar boshqa tartibda kelishi mumkin. Har bir urinish uchun tartib raqami:
// hisoblagichlar (to'g'ri/xato, qolgan xato) faqat oxirgi qo'llanganidan yangiroq javobdan olinadi.
// pending — yuborilayotgan savollar (bir savolga ikki marta yuborilmasin: tez ikki bosish, F1 + sichqoncha)
type AnswerSequence = { issued: number; applied: number; pending: Set<number> };
const answerSequences = new Map<string, AnswerSequence>();

const sequenceOf = (attemptId: string) => {
  let seq = answerSequences.get(attemptId);
  if (!seq) {
    seq = { issued: 0, applied: 0, pending: new Set() };
    answerSequences.set(attemptId, seq);
  }
  return seq;
};

// Tanlov darhol ko'rinadi (optimistik), backend javobi kelgach to'g'ri/xato bo'yaladi (ikkala rejimda).
// Imtihonda xatolar limitidan oshilsa (finished) natija bir oz ko'rsatilib, natija sahifasiga o'tiladi
export const useAnswerMutation = (attemptId: string) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const key = QUERY_KEYS.attempt(attemptId);

  const mutation = useMutation({
    mutationKey: ["attempts", attemptId, "answer"],
    mutationFn: (body: AnswerBody) => answerAttempt(attemptId, body),
    onMutate: async ({ questionId, answerId }) => {
      const seq = ++sequenceOf(attemptId).issued;
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Attempt>(key);
      // Mashq: to'g'ri javob oldindan ma'lum (answerKey) — natija va hisoblagich darhol, server javobi keyin tasdiqlaydi
      const answerKey = prev?.questions.find((q) => q.id === questionId)?.answerKey;
      const instant = answerKey !== undefined;
      if (prev) {
        const patched = patchAttempt(
          prev,
          questionId,
          instant
            ? { myAnswerId: answerId, isCorrect: answerId === answerKey, correctAnswerId: answerKey }
            : { myAnswerId: answerId },
        );
        queryClient.setQueryData(
          key,
          instant
            ? {
                ...patched,
                correctCount: (prev.correctCount ?? 0) + (answerId === answerKey ? 1 : 0),
                wrongCount: (prev.wrongCount ?? 0) + (answerId === answerKey ? 0 : 1),
              }
            : patched,
        );
      }
      if (instant) tgHaptic(answerId === answerKey ? "success" : "error");
      return { seq, instant };
    },
    onSuccess: (res, { questionId }, ctx) => {
      if (!ctx.instant) tgHaptic(res.isCorrect ? "success" : "error");
      // Xato -> "Xatolarim" ga qo'shiladi, to'g'ri javob -> chiqadi (backend): ro'yxat eskirdi
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.mistakeLists, refetchType: "none" });
      const sequence = sequenceOf(attemptId);
      // Shu savolning natijasi har doim yoziladi, umumiy hisoblagichlar — faqat eskirmagan javobdan
      const fresh = ctx.seq > sequence.applied;
      if (fresh) sequence.applied = ctx.seq;
      queryClient.setQueryData<Attempt>(key, (a) => {
        if (!a) return a;
        const patched = patchAttempt(a, questionId, {
          isCorrect: res.isCorrect,
          correctAnswerId: res.correctAnswerId,
          explanation: res.explanation,
        });
        return fresh
          ? {
              ...patched,
              correctCount: res.correctCount,
              wrongCount: res.wrongCount,
              mistakesLeft: res.mistakesLeft,
              finishReason: res.finishReason,
            }
          : patched;
      });
      if (res.finished) {
        notify(i18next.t("test.failedLimit", { count: res.wrongCount }), "info");
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.variants });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.review });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.readinessAll });
          invalidateStudy(queryClient);
          router.replace(ROUTES.result(attemptId));
        }, FINISH_DELAY_MS);
      }
    },
    // Faqat shu savolning tanlovi bekor qilinadi (butun oldingi holat emas — parallel javoblar yo'qolmasin)
    onError: (error, { questionId }, ctx) => {
      queryClient.setQueryData<Attempt>(
        key,
        (a) => a && patchAttempt(a, questionId, { myAnswerId: null, isCorrect: null, correctAnswerId: undefined }),
      );
      const code = getErrorCode(error);
      // Test yakunlangan / vaqt tugagan yoki boshqa qurilmada javob berilgan — holat serverdan qayta olinadi.
      // Darhol ko'rsatilgan (mashq) javobda hisoblagichlar ham oldindan o'zgargan — ular ham serverdan
      if (ctx?.instant || code === "ATTEMPT_FINISHED" || code === "ALREADY_ANSWERED") {
        queryClient.invalidateQueries({ queryKey: key, exact: true });
      }
      notifyApiError(error);
    },
    onSettled: (_res, _error, { questionId }) => {
      sequenceOf(attemptId).pending.delete(questionId);
    },
  });

  // Bir savolga javob faqat bir marta yuboriladi (yuborilayotgan yoki allaqachon javob berilgan bo'lsa — e'tiborsiz)
  const mutate = (body: AnswerBody) => {
    const { pending } = sequenceOf(attemptId);
    const answered = queryClient.getQueryData<Attempt>(key)?.questions.find((q) => q.id === body.questionId)?.myAnswerId;
    if (pending.has(body.questionId) || (answered !== null && answered !== undefined)) return;
    pending.add(body.questionId);
    mutation.mutate(body);
  };

  return { ...mutation, mutate };
};

// Statistika (7/14/30/35, streak), kunlik reja, marafon va qiyin savollar progressi — test tugagach yangilanadi
const invalidateStudy = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plan });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.marathon });
  queryClient.invalidateQueries({ queryKey: ["me", "hard-questions"] });
};

export const useFinishAttemptMutation = (attemptId: string) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["attempts", attemptId, "finish"],
    mutationFn: () => finishAttempt(attemptId),
    onSuccess: (result) => {
      queryClient.setQueryData(QUERY_KEYS.attemptResult(attemptId), result);
      // Variantlar setkasidagi natija va xatolar ro'yxati yangilanadi
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.variants });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.mistakeLists });
      // Takrorlash bosqichlari va tayyorlik foizi o'zgardi
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.review });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.readinessAll });
      // Profildagi testlar tarixi
      queryClient.invalidateQueries({ queryKey: ["attempts", "list"] });
      invalidateStudy(queryClient);
      router.replace(ROUTES.result(attemptId));
    },
    onError: notifyApiError,
  });
};

// ---------- Mehmon ----------
// Mehmon testi tokeni yo'q (token joriy qilinishidan oldingi sessiya) — serverga yubormasdan "sessiya tugadi"
class GuestTokenMissingError extends Error {}

const guestToken = () => {
  const token = useGuestStore.getState().test?.guestToken;
  if (!token) throw new GuestTokenMissingError("guest token missing");
  return token;
};

// 400 INVALID_GUEST_TOKEN (3 soat o'tgan, eski sessiya) yoki token umuman yo'q: test tozalanadi,
// test ekrani "Sessiya tugadi" va "Yangi test" tugmasini ko'rsatadi (components/test). Toast chiqmaydi
const isGuestSessionLost = (error: unknown) =>
  error instanceof GuestTokenMissingError || getErrorCode(error) === "INVALID_GUEST_TOKEN";

// Har bir javob (ikkala rejimda) serverda tekshiriladi. Tanlov darhol yoziladi, xato bo'lsa bekor qilinadi.
// onLimit — imtihonda xatolar maxMistakes dan oshdi (frontend o'zi aniqlaydi)
export const useGuestCheckMutation = (onLimit: () => void) =>
  useMutation({
    mutationKey: ["guest", "check"],
    mutationFn: (body: AnswerBody) => checkGuestAnswer({ ...body, guestToken: guestToken(), lang: currentLang() }),
    onMutate: ({ questionId, answerId }) => {
      const store = useGuestStore.getState();
      store.pick(questionId, answerId);
      // Mashq: natija darhol (answerKey), server javobi keyin xuddi shu natijani yozadi
      const answerKey = store.test?.questions.find((q) => q.id === questionId)?.answerKey;
      if (answerKey === undefined) return { instant: false };
      store.reveal(questionId, { isCorrect: answerId === answerKey, correctAnswerId: answerKey, explanation: null });
      tgHaptic(answerId === answerKey ? "success" : "error");
      return { instant: true };
    },
    onSuccess: (check, { questionId }, ctx) => {
      if (!ctx?.instant) tgHaptic(check.isCorrect ? "success" : "error");
      const store = useGuestStore.getState();
      store.reveal(questionId, check);
      const { test, answers } = useGuestStore.getState();
      if (!test || test.mode !== "exam" || test.maxMistakes == null) return;
      const wrong = Object.values(answers).filter((a) => a.check?.isCorrect === false).length;
      if (wrong > test.maxMistakes) {
        notify(i18next.t("test.failedLimit", { count: wrong }), "info");
        setTimeout(onLimit, FINISH_DELAY_MS);
      }
    },
    onError: (error, { questionId }) => {
      if (isGuestSessionLost(error)) {
        useGuestStore.getState().expire();
        return;
      }
      useGuestStore.getState().unpick(questionId);
      notifyApiError(error);
    },
  });

// timeUp — vaqt tugagani uchun (natijada finishReason: time_up)
export const useGuestFinishMutation = () => {
  const router = useRouter();
  return useMutation({
    mutationKey: ["guest", "finish"],
    mutationFn: (timeUp: boolean = false) => {
      const { test, answers } = useGuestStore.getState();
      if (!test) throw new Error("no guest test");
      const spent = Math.round((Date.now() - test.startedAt) / 1000);
      return getGuestResult({
        guestToken: guestToken(),
        questionIds: test.questions.map((q) => q.id),
        answers: Object.entries(answers).map(([questionId, a]) => ({
          questionId: Number(questionId),
          answerId: a.answerId,
        })),
        durationSec: test.timeLimitSec ? Math.min(spent, test.timeLimitSec) : spent,
        timeUp,
        lang: currentLang(),
      });
    },
    onSuccess: (result) => {
      useGuestStore.getState().complete(result);
      router.replace(ROUTES.result(GUEST_ID));
    },
    // UNKNOWN_QUESTIONS, QUESTION_NOT_IN_ATTEMPT
    onError: (error) => {
      if (isGuestSessionLost(error)) {
        useGuestStore.getState().expire();
        return;
      }
      notifyApiError(error);
    },
  });
};
