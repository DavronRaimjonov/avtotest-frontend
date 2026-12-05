"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";

// "YYYY-MM-DD" (mahalliy vaqt) <-> Date
export const toDayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromDayKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// Bugundan sanagacha qolgan kunlar (0 — bugun)
export const daysUntil = (key: string) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((fromDayKey(key).getTime() - today.getTime()) / 86_400_000);
};

type T = (key: string, opts?: Record<string, unknown>) => unknown;

// Oy va hafta kunlari nomlari tarjimadan (datePicker.*): brauzerlar o'zbek tilidagi Intl nomlarini
// ko'pincha bilmaydi ("2026 M11"). "10-yanvar, 2027" / "10 января 2027"
const list = (t: T, key: string) => t(key, { returnObjects: true }) as string[];

export const formatDayKey = (key: string, t: T) => {
  const d = fromDayKey(key);
  return String(t("datePicker.date", { day: d.getDate(), month: list(t, "datePicker.monthsOf")[d.getMonth()], year: d.getFullYear() }));
};

type Props = {
  value: string | null;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  className?: string;
};

// Oylik kalendar (dushanbadan boshlanadi): oldingi/keyingi oy, min–max dan tashqari kunlar o'chirilgan,
// bugun — ramka, tanlangan — to'q ko'k. Oy va hafta kunlari nomlari — tarjimadan (4 til)
export const Calendar = ({ value, onChange, min, max, className }: Props) => {
  const { t } = useTranslation();
  const start = value ? fromDayKey(value) : min ? fromDayKey(min) : new Date();
  const [view, setView] = useState({ year: start.getFullYear(), month: start.getMonth() });
  const today = toDayKey(new Date());

  const first = new Date(view.year, view.month, 1);
  // Dushanba = 0
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDayKey(new Date(view.year, view.month, i + 1))),
  ];

  const monthKey = (y: number, m: number) => toDayKey(new Date(y, m, 1)).slice(0, 7);
  const canPrev = !min || monthKey(view.year, view.month) > min.slice(0, 7);
  const canNext = !max || monthKey(view.year, view.month) < max.slice(0, 7);
  const shift = (d: number) =>
    setView((v) => {
      const date = new Date(v.year, v.month + d, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });

  const title = `${list(t, "datePicker.months")[view.month]} ${view.year}`;
  const weekdays = list(t, "datePicker.weekdays");

  const navBtn =
    "flex size-9 items-center justify-center rounded-xl text-navy hover:bg-bg disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} disabled={!canPrev} aria-label={t("datePicker.prevMonth")} className={navBtn}>
          <ChevronLeftIcon size={18} />
        </button>
        <b className="text-[15px] font-extrabold" aria-live="polite">
          {title}
        </b>
        <button type="button" onClick={() => shift(1)} disabled={!canNext} aria-label={t("datePicker.nextMonth")} className={navBtn}>
          <ChevronRightIcon size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((w) => (
          <span key={w} className="py-1 text-xs font-bold text-subtle">
            {w}
          </span>
        ))}
        {cells.map((key, i) => {
          if (!key) return <span key={`e${i}`} />;
          const disabled = (!!min && key < min) || (!!max && key > max);
          const selected = key === value;
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={formatDayKey(key, t)}
              onClick={() => onChange(key)}
              className={cn(
                "flex aspect-square items-center justify-center rounded-xl text-sm font-bold transition-colors",
                selected
                  ? "bg-navy text-white"
                  : disabled
                    ? "cursor-not-allowed text-pale"
                    : "text-ink hover:bg-tint-blue",
                !selected && key === today && "ring-1 ring-navy-2 ring-inset",
              )}
            >
              {Number(key.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
};
