"use client";

import { useTranslation } from "react-i18next";
import { ArrowRightIcon, ClockIcon, LockIcon, PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/helpers";
import { focusRing, ProgressBar } from "../parts";

// Kartadagi amal: sahifaga o'tish, tugma (qulf — kirish oynasi yoki paywall) yoki "Tez kunda" (🕓 rejada)
export type HubAction =
  | { type: "link"; href: string }
  | { type: "button"; onClick: () => void; disabled?: boolean }
  | { type: "soon"; href?: string };

export type HubCardProps = {
  title: string;
  desc: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  // ikonka fon va rangi (tint-*)
  tone: string;
  // o'ng yuqoridagi yorliq (PlanTag / PlannedTag)
  tag?: React.ReactNode;
  // qulf: tugma "🔒 Ochish" (oq), aks holda "Boshlash" (to'q)
  locked?: boolean;
  action: HubAction;
  // Mobil qatorda tag o'rniga (masalan, "24/100", "31%", "Bepul" — dizayn M9)
  mobileTag?: React.ReactNode;
  // Tavsif ostidagi kichik yorliq ("Tugallanmagan: 2", "Bepul")
  note?: React.ReactNode;
  // Kompyuter kartasidagi progress (0–100) tavsif tagida: masalan, qiyin savollar "24 / 100 o'zlashtirildi"
  progress?: { value: number; label: string; tone?: string; caption?: string };
  // Mobil qatordagi qisqa tavsif va progress (M8: "18 / 67 yechildi", M9: qiyin savollar chizig'i)
  mobileDesc?: string;
  mobileProgress?: { value: number; label: string; tone?: string };
  // Tugma matni va ikonkasi (standart — "Boshlash" ▶)
  actionLabel?: string;
  className?: string;
  style?: React.CSSProperties;
};

const ActionEl = ({
  action,
  className,
  children,
  label,
}: {
  action: HubAction;
  className: string;
  children: React.ReactNode;
  label?: string;
}) => {
  if (action.type === "button")
    return (
      <button type="button" aria-label={label} disabled={action.disabled} onClick={action.onClick} className={className}>
        {children}
      </button>
    );
  const { href } = action;
  if (!href)
    return (
      <button type="button" aria-label={label} disabled className={className}>
        {children}
      </button>
    );
  return (
    <Link href={href} aria-label={label} className={className}>
      {children}
    </Link>
  );
};

// Kompyuterda — tugmali karta (dizayn 02), mobilda — butun qator bosiladigan ro'yxat elementi
export const HubCard = (p: HubCardProps) => {
  const { t } = useTranslation();
  const soon = p.action.type === "soon";

  return (
    <li className={cn("animate-up list-none", p.className)} style={p.style}>
      {/* Mobil qator */}
      <ActionEl
        action={p.action}
        label={p.title}
        className={cn(
          "flex w-full min-w-0 items-center gap-3 rounded-3xl border border-line bg-white p-4 text-left text-ink no-underline disabled:cursor-default lg:hidden",
          focusRing,
        )}
      >
        <span className={cn("flex size-11 flex-none items-center justify-center rounded-2xl", p.tone)}>
          <p.Icon size={22} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <b className="truncate text-[15px] leading-tight">{p.title}</b>
          <span className="text-[13px] leading-snug text-muted">{p.mobileDesc ?? p.desc}</span>
          {p.mobileProgress && (
            <ProgressBar
              value={p.mobileProgress.value}
              tone={p.mobileProgress.tone ?? "bg-ok"}
              label={p.mobileProgress.label}
              className="mt-1 h-1.5"
            />
          )}
        </span>
        {p.mobileTag ?? p.tag}
        {!p.mobileTag && !p.tag && p.locked && <LockIcon size={16} strokeWidth={2.4} className="flex-none text-subtle" />}
        {!soon && <ArrowRightIcon size={18} className="flex-none text-subtle" />}
      </ActionEl>

      {/* Kompyuter kartasi */}
      <div className="flex h-full min-w-0 flex-col gap-4 rounded-3xl border border-line bg-white p-5 max-lg:hidden xl:p-6">
        <div className="flex items-start justify-between gap-3">
          <span className={cn("flex size-12 flex-none items-center justify-center rounded-2xl", p.tone)}>
            <p.Icon size={24} />
          </span>
          {p.tag}
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="m-0 text-lg leading-tight font-extrabold text-ink">{p.title}</h2>
          <p className="m-0 text-sm leading-snug text-muted">{p.desc}</p>
          {p.note && <div className="flex flex-wrap gap-2">{p.note}</div>}
          {p.progress && (
            <div className="mt-1 flex flex-col gap-2">
              <ProgressBar value={p.progress.value} tone={p.progress.tone ?? "bg-ok"} label={p.progress.label} />
              {p.progress.caption && <span className="text-[13px] text-muted tabular-nums">{p.progress.caption}</span>}
            </div>
          )}
        </div>
        <ActionEl
          action={p.action}
          className={cn(
            "mt-auto flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-3 text-sm font-extrabold no-underline transition-colors",
            focusRing,
            soon
              ? "border border-line bg-white text-subtle hover:text-muted disabled:cursor-default"
              : p.locked
                ? "border border-line bg-white text-ink hover:border-navy"
                : "bg-navy text-white hover:bg-navy-2 disabled:opacity-60",
          )}
        >
          {soon ? <ClockIcon size={18} /> : p.locked ? <LockIcon size={16} strokeWidth={2.4} /> : <PlayIcon size={16} />}
          {soon ? t("testsHub.soon") : p.locked ? t("testsHub.unlock") : (p.actionLabel ?? t("testsHub.start"))}
        </ActionEl>
      </div>
    </li>
  );
};
