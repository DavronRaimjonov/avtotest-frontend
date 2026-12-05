import { cn } from "@/lib/helpers";

export type DonutSegment = { key: string; value: number; className: string };

// Halqa diagramma (inline SVG): segmentlar stroke-dasharray bilan, markazda qiymat va izoh.
// Hammasi 0 bo'lsa — kulrang halqa
export const Donut = ({
  segments,
  center,
  caption,
  label,
  className,
}: {
  segments: DonutSegment[];
  center: React.ReactNode;
  caption?: string;
  label: string;
  className?: string;
}) => {
  const r = 40;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  // Har segment boshlanishi (oldingilar yig'indisi)
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s, i, arr) => ({
      ...s,
      len: total ? (s.value / total) * c : 0,
      start: total ? (arr.slice(0, i).reduce((sum, x) => sum + x.value, 0) / total) * c : 0,
    }));

  return (
    <span role="img" aria-label={label} className={cn("relative flex size-40 flex-none items-center justify-center", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="14" className="stroke-soft" />
        {arcs.map((s) => (
          <circle
            key={s.key}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            strokeWidth="14"
            strokeDasharray={`${s.len} ${c - s.len}`}
            strokeDashoffset={-s.start}
            className={s.className}
          />
        ))}
      </svg>
      <span className="flex flex-col items-center" aria-hidden="true">
        <b className="text-xl leading-none font-extrabold tracking-tight sm:text-2xl">{center}</b>
        {caption && <span className="pt-1 text-xs text-muted sm:text-[13px]">{caption}</span>}
      </span>
    </span>
  );
};
