import axios, { type InternalAxiosRequestConfig } from "axios";
import type { ApiError, PlanFeature } from "@/@types";
import { API_URL, REQUEST_TIMEOUT_MS } from "@/lib/constants";
import { getQueryClient, resetSessionCache } from "@/lib/query-client";
import { QUERY_KEYS } from "@/lib/query-keys";
import { isProtectedPath, localePath, ROUTES, splitLocale } from "@/lib/routes";
import { refreshTokens } from "./auth";
import { withRefreshLock } from "./refresh-lock";
import { clearAuthTokens, getAccessToken, getRefreshToken, hasAuthTokens, saveAuthTokens } from "./token";
import { usePaywallStore } from "@/store/paywall.store";

// Token bilan ishlaydigan so'rovlar. Mehmon uchun ham ishlaydi (token bo'lmasa header qo'shilmaydi)
export const request = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

request.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Bir vaqtda bir nechta so'rov 401 olsa, refresh faqat bir marta chaqiriladi — shu vkladkada (refreshPromise)
// va barcha vkladkalar orasida (withRefreshLock). Refresh token bir martalik: qulfni olgach cookie qayta o'qiladi,
// boshqa vkladka allaqachon yangilagan bo'lsa (token o'zgargan) qayta refresh qilinmaydi — eski token ikkinchi marta
// yuborilsa backend barcha sessiyalarni o'chiradi. Har refresh'dan keyin ikkala token ham saqlanadi (saveAuthTokens).
// ok — yangi tokenlar; rejected — backend refresh tokenni rad etdi (400/401/403) yoki u yo'q → chiqariladi;
// failed — tarmoq uzildi, timeout yoki 5xx: sessiya saqlanadi, faqat shu so'rov xato bilan tugaydi
type RefreshResult = "ok" | "rejected" | "failed";
let refreshPromise: Promise<RefreshResult> | null = null;

const REFRESH_REJECTED_STATUSES = [400, 401, 403];

const runRefresh = () => {
  refreshPromise ??= (async (): Promise<RefreshResult> => {
    const before = getRefreshToken();
    return withRefreshLock(async (): Promise<RefreshResult> => {
      const token = getRefreshToken();
      if (!token) return "rejected";
      // Kutish paytida boshqa vkladka tokenlarni yangiladi — yangi access token cookie'da
      if (token !== before && getAccessToken()) return "ok";
      try {
        saveAuthTokens(await refreshTokens(token));
        return "ok";
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        return status !== undefined && REFRESH_REJECTED_STATUSES.includes(status) ? "rejected" : "failed";
      }
    });
  })().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
};

// Sessiya tugadi: tokenlar va oldingi foydalanuvchi keshi o'chadi. Himoyalangan sahifadan variantlarga qaytariladi.
// Kesh faqat sessiya haqiqatan bor bo'lganda tozalanadi — mehmonning 401 javoblari aylanib qolmasin
const logout = () => {
  const hadSession = hasAuthTokens();
  clearAuthTokens();
  if (typeof window === "undefined") return;
  if (hadSession) resetSessionCache(getQueryClient());
  const { pathname } = window.location;
  if (isProtectedPath(pathname)) window.location.href = localePath(splitLocale(pathname).lang, ROUTES.variants);
};

// Tarif bilan ochiladigan bo'lim (403 PREMIUM_REQUIRED): bitta joyda paywall oynasi ochiladi va
// tarif keshi yangilanadi (muddati tugagan bo'lishi mumkin). Xato komponentga ham qaytadi, lekin toast chiqmaydi
// (generics/notification). /me/explanations — jim: natija sahifasida qulf bloki o'zi ko'rinadi
const onPremiumRequired = (error: unknown) => {
  if (!axios.isAxiosError<ApiError>(error) || typeof window === "undefined") return;
  const data = error.response?.data;
  if (error.response?.status !== 403 || data?.code !== "PREMIUM_REQUIRED") return;
  getQueryClient().invalidateQueries({ queryKey: QUERY_KEYS.accessAll });
  if (error.config?.url?.includes("/me/explanations")) return;
  usePaywallStore.getState().openPaywall((data.params?.feature as PlanFeature | undefined) ?? null);
};

request.interceptors.response.use(
  (response) => response,
  async (error) => {
    onPremiumRequired(error);
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (error.response?.status !== 401 || !original || original._retry) {
      if (error.response?.status === 401) logout();
      return Promise.reject(error);
    }

    original._retry = true;
    // So'rov eski access token bilan ketgan, shu orada (shu yoki boshqa vkladkada) tokenlar yangilangan —
    // refresh'siz yangi token bilan qaytariladi (aks holda yangi refresh token behuda sarflanadi)
    const current = getAccessToken();
    if (current && original.headers.Authorization !== `Bearer ${current}`) return request(original);
    const result = await runRefresh();
    if (result === "ok") return request(original);
    if (result === "rejected") logout();
    return Promise.reject(error);
  },
);
