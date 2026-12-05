"use client";

import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { ClockIcon, GridIcon, HomeIcon, RetryIcon, SettingsIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/helpers";
import { ROUTES, splitLocale } from "@/lib/routes";
import { MoreSheet } from "../more-menu";
import { isNavActive, type NavItem, SIDEBAR_NAV } from "../nav";

const byKey = (key: NavItem["key"]) => SIDEBAR_NAV.find((i) => i.key === key)!;

// "Yana" ochadigan bo'limlar — shu sahifalarda "Yana" tabi faol ko'rinadi
const MORE_MATCH: NavItem = {
  key: "profile",
  href: ROUTES.profile,
  match: [ROUTES.topics, ROUTES.signs, ROUTES.cheatSheets, "/videos", ROUTES.saved, ROUTES.stats, ROUTES.pricing, ROUTES.profile, "/payment", "/lessons", ROUTES.review],
};

const tabClass = "flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-bold no-underline";

// Mobil pastki menyu (dizayn M1): Asosiy, Testlar, Imtihon, Xatolar, Yana.
// "Yana" — qolgan bo'limlar va til, pastdan chiqadigan oynada (MoreSheet)
const TABS: { item: NavItem; label: string; Icon: typeof HomeIcon }[] = [
  { item: byKey("home"), label: "shell.homeShort", Icon: HomeIcon },
  { item: byKey("tests"), label: "shell.tests", Icon: GridIcon },
  { item: byKey("exam"), label: "shell.examShort", Icon: ClockIcon },
  { item: byKey("mistakes"), label: "shell.mistakesShort", Icon: RetryIcon },
];

export const BottomNav = () => (
  <Suspense fallback={<BottomNavView />}>
    <BottomNavWithPath />
  </Suspense>
);

const BottomNavWithPath = () => <BottomNavView pathname={splitLocale(usePathname()).path} />;

const BottomNavView = ({ pathname }: { pathname?: string }) => {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("shell.menu")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="m-0 mx-auto flex h-16 max-w-140 list-none p-0">
        {TABS.map(({ item, label, Icon }) => {
          const active = isNavActive(pathname, item);
          return (
            <li key={label} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(tabClass, active ? "text-navy" : "text-subtle")}
              >
                <Icon size={22} />
                {t(label)}
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <MoreTab active={isNavActive(pathname, MORE_MATCH)} />
        </li>
      </ul>
    </nav>
  );
};

const MoreTab = ({ active }: { active: boolean }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cn(tabClass, active || open ? "text-navy" : "text-subtle")}
      >
        <SettingsIcon size={22} />
        {t("shell.more")}
      </button>
      {/* Portal: pastki menyudagi backdrop-blur fixed oynani o'ziga bog'lab qo'ymasin */}
      {open && createPortal(<MoreSheet onClose={() => setOpen(false)} />, document.body)}
    </>
  );
};
