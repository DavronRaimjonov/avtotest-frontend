import { create } from "zustand";
import type { LoginRequiredReason } from "@/@types";
import { useAuthStore } from "./auth.store";

// "Kirish kerak" oynasi (mehmon yopiq bo'limni bosganda): sababi bilan + "Telegram orqali kirish".
// Oyna (components/auth/login-required) provider'da global mount qilingan
// Backend sabablari (401 LOGIN_REQUIRED params.reason) + UI'dagi aniqroq sabablar
export type LoginReason = LoginRequiredReason | "topic" | "hard" | "mistakes" | "saved";

interface LoginRequiredState {
  open: boolean;
  reason: LoginReason;
  afterLogin: (() => void) | null;
  // Nechta LoginRequiredDialog mount bo'lgan (0 — oyna yo'q, openLogin ishlatiladi)
  mounted: number;
  mount: () => () => void;
  close: () => void;
}

export const useLoginRequiredStore = create<LoginRequiredState>((set) => ({
  open: false,
  reason: "source",
  afterLogin: null,
  mounted: 0,
  mount: () => {
    set((s) => ({ mounted: s.mounted + 1 }));
    return () => set((s) => ({ mounted: s.mounted - 1 }));
  },
  close: () => set({ open: false, afterLogin: null }),
}));

// Mehmonga yopiq amal: "Kirish kerak" oynasi. afterLogin — kirgandan keyin bajariladi (masalan, testni boshlash)
export const requireLogin = (reason: LoginReason, afterLogin?: () => void) => {
  const { mounted } = useLoginRequiredStore.getState();
  if (mounted > 0) useLoginRequiredStore.setState({ open: true, reason, afterLogin: afterLogin ?? null });
  else useAuthStore.getState().openLogin(afterLogin);
};
