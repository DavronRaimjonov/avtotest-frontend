"use client";

import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  BookIcon,
  ChartIcon,
  ClockIcon,
  CrownIcon,
  GridIcon,
  HomeIcon,
  RetryIcon,
  SheetIcon,
  UserIcon,
  VideoIcon,
  WarningIcon,
  PanelToggleIcon,
} from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/helpers";
import { ROUTES, splitLocale } from "@/lib/routes";
import { BRAND_NAME, BrandMark, Logo } from "../logo";
import { isNavActive, type NavItem, type NavKey, PROFILE_NAV, SIDEBAR_NAV } from "../nav";
import { SidebarPlanCard } from "../plan-badge";

export const NAV_ICONS: Record<NavKey, typeof HomeIcon> = {
  home: HomeIcon,
  tests: GridIcon,
  topics: BookIcon,
  exam: ClockIcon,
  mistakes: RetryIcon,
  signs: WarningIcon,
  cheatSheets: SheetIcon,
  videos: VideoIcon,
  stats: ChartIcon,
  pricing: CrownIcon,
  profile: UserIcon,
};

// Yig'ilgan holat shu brauzerda eslab qolinadi (localStorage). Serverda va birinchi renderda — ochiq
const COLLAPSE_KEY = "sidebar_collapsed";
const listeners = new Set<() => void>();
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
};
const setCollapsed = (value: boolean) => {
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
  } catch {}
  listeners.forEach((cb) => cb());
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const useCollapsed = () => useSyncExternalStore(subscribe, readCollapsed, () => false);

// Kompyuterda chapdagi to'q ko'k panel (dizayn: "Bosh panel" ekrani). Mobilda — BottomNav.
// Tepadagi tugma panelni yig'adi: faqat ikonkalar qoladi (nomlari — tooltip va aria-label)
export const Sidebar = () => {
  const { t } = useTranslation();
  const collapsed = useCollapsed();
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh flex-none flex-col bg-navy pt-6 pb-5 text-white transition-[width] duration-200 lg:flex",
        collapsed ? "w-19 px-2.5" : "w-60 px-3.5",
      )}
    >
      <div className={cn("flex items-center gap-2", collapsed ? "flex-col" : "justify-between pl-2.5")}>
        {collapsed ? (
          <Link href={ROUTES.home} aria-label={BRAND_NAME} className="flex no-underline">
            <BrandMark className="h-8 w-auto" />
          </Link>
        ) : (
          <Logo />
        )}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? t("shell.expand") : t("shell.collapse")}
          title={collapsed ? t("shell.expand") : t("shell.collapse")}
          className="flex size-9 flex-none items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/8 hover:text-white"
        >
          <PanelToggleIcon open={!collapsed} size={20} />
        </button>
      </div>
      <Suspense fallback={<SidebarLinks collapsed={collapsed} />}>
        <SidebarWithPath collapsed={collapsed} />
      </Suspense>
    </aside>
  );
};

const SidebarWithPath = ({ collapsed }: { collapsed: boolean }) => (
  <SidebarLinks collapsed={collapsed} pathname={splitLocale(usePathname()).path} />
);

const SidebarLinks = ({ pathname, collapsed }: { pathname?: string; collapsed: boolean }) => {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("shell.menu")}
      className="scrollbar-none mt-5 flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto vh-md:mt-3"
    >
      <ul className="m-0 flex list-none flex-col gap-1 p-0 vh-md:gap-0.5 vh-xs:gap-0">
        {SIDEBAR_NAV.map((item) => (
          <li key={item.key}>
            <SidebarLink
              item={item}
              collapsed={collapsed}
              active={isNavActive(pathname, item)}
              label={t(`shell.${item.key}`)}
            />
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-3 pt-4 pb-2 vh-md:pt-2">
        {/* Past ekranda tarif kartasi yashirinadi (tepadagi tarif belgisi baribir bor) */}
        {!collapsed && (
          <div className="vh-sm:hidden">
            <SidebarPlanCard />
          </div>
        )}
        <SidebarLink
          item={PROFILE_NAV}
          collapsed={collapsed}
          active={isNavActive(pathname, PROFILE_NAV)}
          label={t("shell.profile")}
        />
      </div>
    </nav>
  );
};

const SidebarLink = ({
  item,
  active,
  label,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  label: string;
  collapsed: boolean;
}) => {
  const Icon = NAV_ICONS[item.key];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        "flex h-11 flex-none items-center gap-3 rounded-xl text-sm font-bold whitespace-nowrap no-underline transition-colors vh-md:h-10 vh-sm:h-9 vh-xs:h-8",
        collapsed ? "justify-center px-0" : "px-3.5",
        active ? "bg-white/8 text-accent" : "text-white/85 hover:bg-white/5 hover:text-white",
      )}
    >
      <Icon size={20} className="flex-none" />
      {!collapsed && label}
    </Link>
  );
};
