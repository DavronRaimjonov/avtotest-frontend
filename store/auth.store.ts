import { create } from "zustand";
import type { TelegramPending } from "@/@types";
import { isLoginPath, safeInternalPath } from "@/lib/routes";

// Kirish — alohida sahifa (/login), modal emas. openLogin holatni o'rnatadi, components/auth/login-sync
// foydalanuvchini /login ga olib o'tadi (returnTo — qaytiladigan sahifa). Kirish tugagach yoki bekor qilinganda
// returnTo ga qaytiladi, keyin afterLogin bajariladi
type Navigate = (href: string) => void;

// Kirish oynasidagi bosqichlar: login (Telegram tugmasi + telefon/parol) → telegram (bot orqali) → setPassword
// (yangi ro'yxatdan o'tganga majburiy "Parol yarating" yoki eski parolsiz akkauntga set-password), forgot → reset (kod Telegram botga), change (parolni almashtirish), telegramLink (profilga ulash)
// telegramPhone — Mini App'da yangi foydalanuvchi raqamini ulashadi
export type AuthView =
  | "login"
  | "forgot"
  | "reset"
  | "change"
  | "telegram"
  | "telegramLink"
  | "setPassword"
  | "telegramPhone";

interface AuthState {
  // Cookie'da token bormi. Serverda va birinchi renderda false —
  // provider mount bo'lgach cookie'dan o'qib qo'yadi, shunda hydration mos keladi
  hasSession: boolean;
  setHasSession: (hasSession: boolean) => void;

  // Kirish sahifasi ochiqmi (loginOpen) va undan qayerga qaytiladi. navigate — login-sync ro'yxatdan o'tkazadi
  returnTo: string | null;
  navigate: Navigate | null;
  setNavigate: (navigate: Navigate) => void;
  // Kirish sahifasi. afterLogin — kirgandan keyin bajariladigan amal (masalan, testni boshlash)
  loginOpen: boolean;
  view: AuthView;
  // forgot / reset bosqichlari uchun telefon va "Qayta yuborish" ochiladigan vaqt (Date.now() ms)
  phone: string;
  resendAt: number;
  afterLogin: (() => void) | null;
  openLogin: (afterLogin?: () => void, view?: AuthView) => void;
  setView: (view: AuthView, patch?: { phone?: string; resendInSec?: number }) => void;
  closeLogin: () => void;
  // Oyna yopiladi va kirishdan oldin so'ralgan amal bajariladi ("Parol yarating" qadamidan keyin)
  finishLogin: () => void;
  // Telegram tasdiqladi, lekin parol yo'q (status=password_required): "Parol yarating" → telegram/complete.
  // null — oddiy set-password (kirgan, paroli yo'q foydalanuvchi)
  telegramPending: TelegramPending | null;
  askTelegramPassword: (pending: TelegramPending) => void;
  // Mini App (sayt Telegram ichida): login oynasi, telefon/parol, "Chiqish" ko'rsatilmaydi — kirish initData bilan.
  // miniAppAuth — shu kirishni (qayta) boshlaydi; openLogin uni chaqiradi
  miniApp: boolean;
  miniAppAuth: (() => void) | null;
  setMiniApp: (auth: () => void) => void;
  // phone_required: raqam ulashilgach shu token bo'yicha status so'raladi
  phoneToken: string | null;
  askPhone: (token: string) => void;
  // Serverda Telegram bot sozlanmagan (503 TELEGRAM_AUTH_DISABLED) — tugma o'rniga ogohlantirish
  telegramOff: boolean;
  setTelegramOff: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  hasSession: false,
  setHasSession: (hasSession) => set({ hasSession }),

  returnTo: null,
  navigate: null,
  setNavigate: (navigate) => set({ navigate }),
  loginOpen: false,
  view: "login",
  phone: "",
  resendAt: 0,
  afterLogin: null,
  openLogin: (afterLogin, view = "login") => {
    const { miniAppAuth } = get();
    // Mini App'da kirish oynasi yo'q: Telegram akkaunti bilan avtomatik kiriladi
    if (miniAppAuth && (view === "login" || view === "telegram")) {
      set({ afterLogin: afterLogin ?? null });
      miniAppAuth();
      return;
    }
    set({ loginOpen: true, view, afterLogin: afterLogin ?? null });
  },
  setView: (view, patch) =>
    set((s) => ({
      view,
      phone: patch?.phone ?? s.phone,
      resendAt: patch?.resendInSec !== undefined ? Date.now() + patch.resendInSec * 1000 : s.resendAt,
    })),
  closeLogin: () => {
    leaveLoginPage(get());
    set({ ...RESET });
  },
  finishLogin: () => {
    const state = get();
    leaveLoginPage(state);
    set({ ...RESET });
    state.afterLogin?.();
  },
  telegramPending: null,
  askTelegramPassword: (telegramPending) => set({ telegramPending, view: "setPassword", loginOpen: true, phoneToken: null }),
  miniApp: false,
  miniAppAuth: null,
  setMiniApp: (miniAppAuth) => set({ miniApp: true, miniAppAuth }),
  phoneToken: null,
  askPhone: (phoneToken) => set({ phoneToken, view: "telegramPhone", loginOpen: true }),
  telegramOff: false,
  setTelegramOff: () => set({ telegramOff: true }),
}));

const RESET = {
  loginOpen: false,
  afterLogin: null,
  view: "login",
  telegramPending: null,
  phoneToken: null,
  returnTo: null,
} as const;

// /login sahifasidan kelgan joyga qaytish (to'g'ridan-to'g'ri ochilgan bo'lsa — bosh sahifaga)
const leaveLoginPage = ({ navigate, returnTo }: AuthState) => {
  if (typeof window === "undefined" || !isLoginPath(window.location.pathname)) return;
  // returnTo tashqaridan (?next=) kelishi mumkin — qaytishdan oldin yana tekshiriladi
  navigate?.(safeInternalPath(returnTo) ?? "/");
};
