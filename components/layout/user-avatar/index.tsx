"use client";

import Image from "next/image";
import { useTranslation } from "react-i18next";
import { LoginIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useMeQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";

export const initialsOf = (firstName?: string | null, lastName?: string | null) =>
  [firstName, lastName]
    .filter(Boolean)
    .map((w) => w!.trim()[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

// Sariq doira ichida bosh harflar (yoki Telegram rasmi) → Profil. Mehmonga — "Kirish"
export const UserAvatar = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openLogin = useAuthStore((s) => s.openLogin);
  const { data: me } = useMeQuery();

  if (!hasSession)
    return (
      <button
        type="button"
        onClick={() => openLogin()}
        className={cn(
          "btn-hover flex h-10 items-center justify-center gap-2 rounded-full bg-navy px-4 text-[13px] font-extrabold text-white",
          className,
        )}
      >
        <LoginIcon size={16} />
        {t("common.login")}
      </button>
    );

  return (
    <Link
      href={ROUTES.profile}
      aria-label={t("shell.profile")}
      className={cn(
        "flex size-10 flex-none items-center justify-center overflow-hidden rounded-full bg-accent text-sm font-extrabold text-navy no-underline",
        className,
      )}
    >
      {me?.avatarUrl ? (
        <Image src={me.avatarUrl} alt="" width={52} height={52} className="size-full object-cover" unoptimized />
      ) : (
        initialsOf(me?.firstName, me?.lastName)
      )}
    </Link>
  );
};
