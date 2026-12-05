"use client";

import { useId } from "react";
import type { UserStats } from "@/@types";
import { cn } from "@/lib/helpers";

// Mavzular xaritasi radari — bosh panel (01, M1) va statistika (13, M7) uchun umumiy

export type TopicStat = UserStats["topics"][number];

// Radar uchun qisqa nom: uzun bo'lsa birinchi so'z (to'liq nom — <title>da)
const shortName = (name: string) => {
  const s = name.length > 12 ? name.split(/\s+/)[0] : name;
  return s.length > 12 ? `${s.slice(0, 11)}…` : s;
};

const dotTone = (rate: number) => (rate >= 80 ? "fill-ok" : rate >= 60 ? "fill-accent" : "fill-bad");

// Radar uchun mavzular: eng ko'p ishlangan 8 tasi, asl tartibda
export const radarTopics = (topics: TopicStat[]) => {
  const answered = topics.filter((x) => x.answered > 0);
  const top = new Set([...answered].sort((a, b) => b.answered - a.answered).slice(0, 8).map((x) => x.id));
  return answered.filter((x) => top.has(x.id));
};

// Radar (inline SVG): sakkizburchak to'r, ko'k ko'pburchak, nuqtalar rangi — ≥80 yashil, 60–79 sariq, <60 qizil
export const Radar = ({ topics, className }: { topics: TopicStat[]; className?: string }) => {
  const titleId = useId();
  const n = topics.length;
  const cx = 200;
  const cy = 170;
  const R = 112;
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  const poly = (r: (i: number) => number) =>
    topics.map((_, i) => pt(i, r(i)).map((v) => v.toFixed(1)).join(",")).join(" ");

  return (
    <svg viewBox="0 0 400 340" className={cn("h-auto w-full max-w-100", className)} role="img" aria-labelledby={titleId}>
      <title id={titleId}>{topics.map((x) => `${x.name}: ${x.correctRate}%`).join(", ")}</title>
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon key={k} points={poly(() => R * k)} className="fill-none stroke-line" strokeWidth={1} />
      ))}
      {topics.map((x, i) => {
        const [x2, y2] = pt(i, R);
        return <line key={x.id} x1={cx} y1={cy} x2={x2} y2={y2} className="stroke-line" strokeWidth={1} />;
      })}
      <polygon
        points={poly((i) => (R * Math.max(0, Math.min(100, topics[i].correctRate))) / 100)}
        className="fill-[#2F6BFF]/20 stroke-[#2F6BFF]"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {topics.map((x, i) => {
        const [px, py] = pt(i, (R * Math.max(0, Math.min(100, x.correctRate))) / 100);
        return <circle key={x.id} cx={px} cy={py} r={4.5} className={cn("stroke-white", dotTone(x.correctRate))} strokeWidth={1.5} />;
      })}
      {topics.map((x, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
        const [lx, ly] = pt(i, R + 16);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        return (
          <text
            key={x.id}
            x={lx}
            y={ly + (sin < -0.3 ? -2 : sin > 0.3 ? 12 : 5)}
            textAnchor={cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle"}
            className="fill-muted text-[13px] font-medium"
          >
            {shortName(x.name)}
          </text>
        );
      })}
    </svg>
  );
};
