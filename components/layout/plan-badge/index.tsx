"use client";

import { useTranslation } from "react-i18next";
import { CrownIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useAccess } from "@/hooks/useAccess";
import { cn, daysLeft, formatDate } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";

// Tarif nomi: planTitle yoki kodi ("pro" → "Pro")
const planName = (current: { planCode: string; planTitle: string | null }) =>
  current.planTitle ??
  current.planCode.charAt(0).toUpperCase() + current.planCode.slice(1);

// Markaz o'quvchisi (planCode "school") — "O'quv markaz · 23.12.2026" ("Pro · N kun" emas, API-app.md §5)
const SCHOOL_PLAN = "school";

// Oxirgi kirish kuni: navbatdagi davrlar bilan (accessUntil), bo'lmasa joriy tarif tugashi
const accessEnd = (access: {
  accessUntil: string | null;
  current: { expiresAt: string };
}) => access.accessUntil ?? access.current.expiresAt;

// Tepada: "Pro · 28 kun qoldi" (sariq), markaz o'quvchisida "O'quv markaz · 23.12.2026", yoki "Tarif olish".
// Mehmonda ko'rinmaydi. short — mobil bosh panel ("Pro · 28 kun"). Sana / kunlar — GET /me/access dan

export const PlanBadge = ({
  short,
  className,
}: {
  short?: boolean;
  className?: string;
}) => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const { access, isLoading } = useAccess();
  if (!hasSession || isLoading) return null;
  const current = access?.current;
  const school = current?.planCode === SCHOOL_PLAN;

  return (
    <Link
      href={school ? ROUTES.profile : ROUTES.pricing}
      className={cn(
        "flex h-10 flex-none items-center gap-1.5 rounded-full px-3.5 text-[13px] font-extrabold whitespace-nowrap no-underline",
        current
          ? "bg-accent text-navy"
          : "border border-line bg-white text-ink hover:border-pale",
        className,
      )}
    >
      <CrownIcon
        size={17}
        className={cn("flex-none", !current && "text-navy-2")}
      />
      <span className="truncate">
        {current
          ? school
            ? t("shell.schoolBadge", {
                date: formatDate(accessEnd({ ...access, current })),
              })
            : t(short ? "shell.planLeftShort" : "shell.planLeft", {
                plan: planName(current),
                count: daysLeft(accessEnd({ ...access, current })),
              })
          : t("shell.getPlan")}
      </span>
    </Link>
  );
};

// Sidebar pastidagi karta: "PRO · 23.12.2026 gacha · 28 kun qoldi" (markaz o'quvchisida "O'QUV MARKAZ · 23.12.2026 gacha")
export const SidebarPlanCard = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const { access } = useAccess();
  const current = access?.current;
  if (!hasSession || !current) return null;
  const until = accessEnd({ ...access, current });
  const school = current.planCode === SCHOOL_PLAN;
  return (
    <Link
      href={ROUTES.profile}
      className="flex flex-col items-start gap-2 rounded-2xl bg-white/6 p-4 no-underline"
    >
      <span className="rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-navy uppercase">
        {school ? t("shell.school") : planName(current)}
      </span>
      <span className="text-[13px] leading-snug text-pale">
        {school
          ? t("shell.schoolUntil", { date: formatDate(until) })
          : t("shell.planUntil", {
              date: formatDate(until),
              count: daysLeft(until),
            })}
      </span>
    </Link>
  );
};
