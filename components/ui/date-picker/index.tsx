"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Calendar, formatDayKey } from "@/components/ui/calendar";
import { CalendarIcon, ChevronDownIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";

type Props = {
  id?: string;
  label?: string;
  value: string | null;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  align?: "left" | "right";
  className?: string;
};

// Dizayndagi sana tanlagich: oq "pill" tugma (📅 10-yanvar, 2027 ▾) + ochiladigan kalendar.
// Brauzerning oddiy <input type="date"> i o'rniga
export const DatePicker = ({ id, label, value, onChange, min, max, disabled, align = "left", className }: Props) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-11 w-full items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[15px] font-bold transition-colors hover:border-pale focus-visible:ring-2 focus-visible:ring-navy-2 focus-visible:outline-none disabled:opacity-60",
          open && "border-navy-2",
          value ? "text-ink" : "text-muted",
        )}
      >
        <CalendarIcon size={17} className="flex-none text-navy-2" />
        <span className="flex-1 truncate text-left">{value ? formatDayKey(value, t) : t("datePicker.placeholder")}</span>
        <ChevronDownIcon size={16} className={cn("flex-none text-subtle transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={cn(
            "absolute top-[calc(100%+6px)] z-40 w-76 animate-fade-in rounded-2xl border border-line bg-white p-3 shadow-float",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          <Calendar
            value={value}
            min={min}
            max={max}
            onChange={(v) => {
              onChange(v);
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
};
