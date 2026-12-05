import { ROUTES } from "@/lib/routes";

// Ilova navigatsiyasi (sidebar va mobil pastki menyu). match — shu bo'lim faol hisoblanadigan yo'llar.
// Matn — shell.<key>
export type NavKey =
  | "home"
  | "tests"
  | "topics"
  | "exam"
  | "mistakes"
  | "signs"
  | "cheatSheets"
  | "videos"
  | "stats"
  | "pricing"
  | "profile";

export type NavItem = { key: NavKey; href: string; match: string[] };

export const SIDEBAR_NAV: NavItem[] = [
  { key: "home", href: ROUTES.home, match: [] },
  { key: "tests", href: ROUTES.tests, match: [ROUTES.tests, ROUTES.variants, ROUTES.hard, ROUTES.marathon, ROUTES.saved] },
  { key: "topics", href: ROUTES.topics, match: [ROUTES.topics] },
  { key: "exam", href: ROUTES.exam, match: [ROUTES.exam] },
  { key: "mistakes", href: ROUTES.mistakes, match: [ROUTES.mistakes] },
  { key: "signs", href: ROUTES.signs, match: [ROUTES.signs] },
  { key: "cheatSheets", href: ROUTES.cheatSheets, match: [ROUTES.cheatSheets] },
  { key: "videos", href: ROUTES.videos(), match: ["/videos"] },
  { key: "stats", href: ROUTES.stats, match: [ROUTES.stats] },
  { key: "pricing", href: ROUTES.pricing, match: [ROUTES.pricing, "/payment"] },
];

// Sidebar pastida (tarif kartasi ostida)
export const PROFILE_NAV: NavItem = { key: "profile", href: ROUTES.profile, match: [ROUTES.profile] };

// pathname — tilsiz yo'l (splitLocale(...).path)
export const isNavActive = (pathname: string | undefined, item: NavItem) => {
  if (!pathname) return false;
  if (item.href === ROUTES.home) return pathname === "/";
  return item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
};
