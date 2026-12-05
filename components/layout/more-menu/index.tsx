"use client";

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  BookIcon,
  BookmarkIcon,
  BuildingIcon,
  ChartIcon,
  ChevronRightIcon,
  CrownIcon,
  SheetIcon,
  UserIcon,
  VideoIcon,
  WarningIcon,
} from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useLang } from "@/hooks/useLang";
import { TEST_LANGS } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";

// O'quv markaz bo'limi profil sahifasida (#school); Mini App ichida ko'rsatilmaydi (API-app 2.10)
const ITEMS = [
  { key: "topics", href: ROUTES.topics, Icon: BookIcon },
  { key: "signs", href: ROUTES.signs, Icon: WarningIcon },
  { key: "cheatSheets", href: ROUTES.cheatSheets, Icon: SheetIcon },
  { key: "videos", href: ROUTES.videos(), Icon: VideoIcon },
  { key: "saved", href: ROUTES.saved, Icon: BookmarkIcon },
  { key: "stats", href: ROUTES.stats, Icon: ChartIcon },
  { key: "pricing", href: ROUTES.pricing, Icon: CrownIcon },
  { key: "school", href: `${ROUTES.profile}#school`, Icon: BuildingIcon, web: true },
  { key: "profileSettings", href: ROUTES.profile, Icon: UserIcon },
] as const;

const LANG_SHORT: Record<string, string> = { uzb: "O‘z", uzc: "Ўз", ru: "Рус", kk: "Қаз" };

// Mobil "Yana" (dizayn M6): pastdan chiqadigan oyna — bo'limlar ro'yxati va 4 til tugmasi.
// Ekranni to'liq egallamaydi (kontent balandligida, ko'pi bilan 85%), fon yoki Esc bilan yopiladi
export const MoreSheet = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    // Orqadagi sahifa aylanmasin
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in flex-col justify-end bg-navy/50 lg:hidden" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("shell.more")}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] animate-sheet-up flex-col rounded-t-3xl bg-bg px-4 pt-2.5 pb-[max(16px,env(safe-area-inset-bottom))]"
      >
        <span aria-hidden="true" className="mx-auto mb-3 h-1.5 w-10 flex-none rounded-full bg-pale" />
        <h2 className="m-0 mb-3 px-1 text-xl font-extrabold tracking-tight text-ink">{t("shell.more")}</h2>
        <div className="overflow-y-auto overscroll-contain">
          <MoreMenu onNavigate={onClose} />
        </div>
      </div>
    </div>
  );
};

const MoreMenu = ({ onNavigate }: { onNavigate: () => void }) => {
  const { t } = useTranslation();
  const { lang, setLang } = useLang();
  const miniApp = useAuthStore((s) => s.miniApp);

  return (
    <div className="flex flex-col gap-2">
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {ITEMS.filter((i) => !("web" in i && miniApp)).map(({ key, href, Icon }) => (
          <li key={key}>
            <Link
              href={href}
              onClick={onNavigate}
              className="flex h-12 min-w-0 items-center gap-3.5 rounded-2xl border border-line bg-white px-4 text-[15px] font-bold text-ink no-underline"
            >
              <Icon size={20} className="flex-none text-navy" />
              <span className="min-w-0 flex-1 truncate">{t(`shell.${key}`)}</span>
              <ChevronRightIcon size={16} className="flex-none text-subtle" />
            </Link>
          </li>
        ))}
      </ul>
      <div role="radiogroup" aria-label={t("common.chooseLang")} className="grid grid-cols-4 gap-2 pt-1.5">
        {TEST_LANGS.map((l) => (
          <button
            key={l.value}
            type="button"
            role="radio"
            aria-checked={l.value === lang}
            aria-label={l.label}
            onClick={() => setLang(l.value)}
            className={cn(
              "h-11 rounded-2xl border text-sm font-extrabold",
              l.value === lang ? "border-navy bg-navy text-white" : "border-line bg-white text-ink",
            )}
          >
            {LANG_SHORT[l.value]}
          </button>
        ))}
      </div>
    </div>
  );
};
