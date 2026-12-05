"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { cn } from "@/lib/helpers";

type Props = {
  labelledBy: string;
  describedBy?: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
};

// Test ekranidagi oynalar (yakunlash, xato haqida xabar): fon bosilsa yoki Escape — yopiladi.
// Ochilganda birinchi fokuslanadigan element ([data-autofocus] bo'lsa — o'sha) fokus oladi, yopilganda fokus qaytadi
export const Modal = ({ labelledBy, describedBy, onClose, children, className }: Props) => {
  const ref = useRef<HTMLDivElement>(null);

  // Ota komponent har soniyada (taymer) qayta chiziladi — effekt faqat ochilganda bir marta ishlaydi
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    // Fokus oyna ichida aylanadi
    if (e.key === "Tab" && ref.current) {
      const items = ref.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]), textarea, input, a[href], [tabindex]:not([tabindex='-1'])",
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const auto = ref.current?.querySelector<HTMLElement>("[data-autofocus]");
    (auto ?? ref.current?.querySelector<HTMLElement>("button, textarea"))?.focus();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-navy/55 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[90dvh] w-full max-w-120 min-w-0 flex-col gap-4 overflow-y-auto rounded-3xl bg-white p-5 text-ink shadow-float sm:p-6",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
};
