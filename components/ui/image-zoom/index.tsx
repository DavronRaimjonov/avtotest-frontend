"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { XIcon } from "@/components/ui/icons";

// Rasmni butun ekranda ko'rish. Rasm o'z nisbatida ekranga sig'adi (telefonda — kenglik bo'yicha, kompyuterda — balandlik bo'yicha).
// Fon yoki rasm bosilsa / Esc — yopiladi; ochiq paytda sahifa aylanmaydi
export const ImageZoom = ({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) => {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Ota komponent har soniyada (taymer) qayta chiziladi — effekt faqat ochilganda bir marta ishlaydi
  const onEscape = useEffectEvent((e: KeyboardEvent) => e.key === "Escape" && onClose());
  useEffect(() => {
    closeRef.current?.focus();
    window.addEventListener("keydown", onEscape);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onEscape);
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("testUi.zoom")}
      onClick={onClose}
      className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-navy/90 px-3 pt-16 pb-6 sm:p-10"
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label={t("common.close")}
        className="absolute top-[max(12px,env(safe-area-inset-top))] right-3 flex size-11 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 sm:top-4 sm:right-4"
      >
        <XIcon size={20} />
      </button>
      {/* Asl o'lcham noma'lum — next/image o'rniga oddiy img: nisbat saqlanib ekranga sig'adi */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        decoding="async"
        className="block h-auto max-h-full w-full max-w-300 rounded-2xl object-contain sm:h-full sm:rounded-none"
      />
    </div>
  );
};

// Rasm qutisi: kattalashtirish mumkin bo'lsa — tugma, aks holda (Mini App) — oddiy div
export const ZoomTrigger = ({
  enabled,
  onZoom,
  className,
  children,
}: {
  enabled: boolean;
  onZoom: () => void;
  className: string;
  children: React.ReactNode;
}) => {
  const { t } = useTranslation();
  if (!enabled) return <div className={className}>{children}</div>;
  return (
    <button
      type="button"
      onClick={onZoom}
      aria-haspopup="dialog"
      aria-label={t("testUi.zoom")}
      className={`${className} cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy`}
    >
      {children}
    </button>
  );
};
