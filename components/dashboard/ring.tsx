import { cn } from "@/lib/helpers";

// Tayyorlik foizi aylanasi. tone: dark — to'q fonda sariq (mobil bosh panel), light — oq kartada ko'k.
// value null — ma'lumot yo'q ("—")
export const ReadinessRing = ({
  value,
  label,
  tone = "dark",
  className,
  valueClassName,
}: {
  value: number | null;
  label?: string;
  tone?: "dark" | "light";
  className?: string;
  // Foiz matni o'lchami (masalan, bosh paneldagi katta aylana)
  valueClassName?: string;
}) => {
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = Math.min(100, Math.max(0, value ?? 0));
  const dark = tone === "dark";
  return (
    <span
      role="img"
      aria-label={`${label ?? ""} ${value ?? "—"}%`.trim()}
      className={cn("relative flex size-40 flex-none items-center justify-center", className)}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className={dark ? "stroke-white/12" : "stroke-soft"} />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className={cn("transition-[stroke-dashoffset] duration-700", dark ? "stroke-accent" : "stroke-[#2F6BFF]")}
        />
      </svg>
      <span className="flex flex-col items-center" aria-hidden="true">
        <b className={cn("leading-none font-extrabold tracking-tight", dark ? "text-[22px] text-white" : "text-[32px] text-ink", valueClassName)}>
          {value === null ? "—" : `${value}%`}
        </b>
        {label && <span className={cn("pt-1.5 text-sm", dark ? "text-pale" : "text-muted")}>{label}</span>}
      </span>
    </span>
  );
};
