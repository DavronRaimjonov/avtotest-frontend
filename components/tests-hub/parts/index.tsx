"use client";

import { useTranslation } from "react-i18next";
import { CheckIcon, LockIcon, RetryIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";
import { PlannedIcon } from "../icons";

// Testlar bo'limidagi umumiy kichik bo'laklar: progress chiziq, xato bloki, segment tanlov, yorliqlar

export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

// Foiz bo'yicha rang (tayyorlik darajalari): 85+ yashil, 70+ sariq, 50+ to'q sariq, qolgani qizil
export const percentTone = (value: number) =>
  value >= 85 ? "bg-ok" : value >= 70 ? "bg-accent" : value >= 50 ? "bg-warn" : "bg-bad";

// Foiz yorlig'i (pill) ranglari — percentTone bilan bir xil darajalar
export const percentPill = (value: number) =>
  value >= 85
    ? "bg-ok-bg text-ok-text"
    : value >= 70
      ? "bg-tint-yellow text-tint-yellow-fg"
      : value >= 50
        ? "bg-warn-bg text-warn-text"
        : "bg-bad-bg text-bad-text";

export const ProgressBar = ({
  value,
  tone = "bg-navy-2",
  className,
  label,
}: {
  value: number;
  tone?: string;
  className?: string;
  label?: string;
}) => {
  const v = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <span
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("block h-2 w-full overflow-hidden rounded-full bg-soft", className)}
    >
      <span className={cn("block h-full rounded-full transition-[width]", tone)} style={{ width: `${v}%` }} />
    </span>
  );
};

export const ErrorBox = ({ text, onRetry, className }: { text: string; onRetry?: () => void; className?: string }) => {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-3xl border border-bad-line bg-bad-bg p-4 text-sm text-bad-text sm:p-5",
        className,
      )}
    >
      <b>{text}</b>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={cn("flex h-10 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white", focusRing)}
        >
          <RetryIcon size={16} />
          {t("common.retry")}
        </button>
      )}
    </div>
  );
};

// Bitta tanlovli segment (savollar soni, rejim, til). Tugmalar aria-pressed bilan
export const Segmented = <T extends string | number>({
  options,
  value,
  onChange,
  label,
  className,
  itemClassName,
}: {
  options: { value: T; label: React.ReactNode; disabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
  itemClassName?: string;
}) => (
  <div role="group" aria-label={label} className={cn("flex gap-1 rounded-2xl bg-bg p-1", className)}>
    {options.map((o) => {
      const on = o.value === value;
      return (
        <button
          key={o.value}
          type="button"
          aria-pressed={on}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border-0 px-3 text-sm font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy disabled:opacity-50",
            on ? "bg-navy text-white" : "bg-transparent text-ink hover:bg-white",
            itemClassName,
          )}
        >
          {o.label}
        </button>
      );
    })}
  </div>
);

export const CheckList = ({ items, className }: { items: string[]; className?: string }) => (
  <ul className={cn("m-0 flex list-none flex-col gap-3 p-0", className)}>
    {items.map((text) => (
      <li key={text} className="flex items-start gap-2.5 text-sm leading-snug text-ink">
        <CheckIcon size={16} strokeWidth={2.6} className="mt-0.5 flex-none text-ok" />
        {text}
      </li>
    ))}
  </ul>
);

export const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <section className={cn("rounded-3xl border border-line bg-white p-4 sm:p-6", className)}>{children}</section>
);

// Tarif qulfi yorlig'i: "🔒 Standart+", "🔒 Pro", "🔒 Max". dark — to'q fonda (mnemonika kartasi)
export const PlanTag = ({ plan, tone = "yellow" }: { plan: string; tone?: "yellow" | "blue" | "dark" }) => (
  <span
    className={cn(
      "inline-flex h-6 flex-none items-center gap-1 rounded-full px-2.5 text-xs font-extrabold",
      tone === "yellow" && "bg-tint-yellow text-tint-yellow-fg",
      tone === "blue" && "bg-tint-blue text-navy-2",
      tone === "dark" && "bg-navy text-accent",
    )}
  >
    <LockIcon size={11} strokeWidth={2.6} />
    {plan}
  </span>
);

// 🕓 "Rejada" — backendda hali yo'q bo'lim
export const PlannedTag = () => {
  const { t } = useTranslation();
  return (
    <span className="inline-flex h-6 flex-none items-center gap-1 rounded-full bg-[#EFEAFE] px-2.5 text-xs font-extrabold text-[#6B3FD4]">
      <PlannedIcon size={13} strokeWidth={2.4} />
      {t("testsHub.planned")}
    </span>
  );
};

// Kichik rangli yorliq: "Tugallanmagan: 2", "24/100", "31%", "Bepul"
const PILL_TONE = {
  green: "bg-ok-bg text-ok-text",
  yellow: "bg-tint-yellow text-tint-yellow-fg",
  blue: "bg-tint-blue text-navy-2",
} as const;

export const Pill = ({ tone, children }: { tone: keyof typeof PILL_TONE; children: React.ReactNode }) => (
  <span
    className={cn(
      "inline-flex h-6 flex-none items-center rounded-full px-2.5 text-xs font-extrabold whitespace-nowrap tabular-nums",
      PILL_TONE[tone],
    )}
  >
    {children}
  </span>
);

// Raqamlar "1 353" ko'rinishida
const numberFormat = new Intl.NumberFormat("ru-RU");
export const formatCount = (n: number) => numberFormat.format(n);
