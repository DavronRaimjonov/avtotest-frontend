"use client";

import { toast } from "sonner";
import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";

type Tone = "success" | "error";

// Dizayndagi toast: to'q ko'k (✓ "Saqlandi", "Xabaringiz yuborildi") yoki qizil ("! Javob yuborilmadi")
export const ToastView = ({ message, tone = "success" }: { message: string; tone?: Tone }) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    className={cn(
      "flex w-full max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm leading-snug font-bold text-white shadow-float",
      tone === "error" ? "bg-bad-text" : "bg-navy",
    )}
  >
    {tone === "error" ? (
      <b className="w-4 flex-none text-center" aria-hidden="true">
        !
      </b>
    ) : (
      <CheckIcon size={16} strokeWidth={2.6} className="mt-0.5 flex-none text-ok" />
    )}
    <span className="min-w-0 flex-1">{message}</span>
  </div>
);

// Dizayn uslubidagi toast (Toaster provider'da). notify() dan farqi — ko'rinishi dizayndagidek
export const showToast = (message: string, tone: Tone = "success") =>
  toast.custom(() => <ToastView message={message} tone={tone} />, { duration: tone === "error" ? 5000 : 3000 });
