import { useSyncExternalStore } from "react";
import { isMiniAppLaunch } from "@/lib/telegram";

const subscribe = () => () => {};

// Rasmni kattalashtirish faqat brauzerda: Telegram Mini App ichida o'chiq.
// Serverda true — gidratsiyadan keyin Mini App'da false bo'ladi (mismatch xatosisiz)
export const useImageZoom = () => useSyncExternalStore(subscribe, () => !isMiniAppLaunch(), () => true);
