"use client";

import { useTranslation } from "react-i18next";
import type { Attempt } from "@/@types";
import { BookmarkIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, FlagIcon, GridIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";
import { TestCounts } from "../question-sheet";

type Props = {
  attempt: Attempt;
  // Hisoblar o'rniga (jamoaviy testda to'g'ri/xato ko'rsatilmaydi — "Javob berildi: 5 / 20")
  status?: React.ReactNode;
  isFirst: boolean;
  isLast: boolean;
  finishing: boolean;
  saved: boolean;
  onPrev: () => void;
  onNext: () => void;
  // Oxirgi savolda "Keyingi" o'rnida "Yakunlash"
  onFinish: () => void;
  // Mobil: savollar ro'yxati oynasi, saqlash va xabar (kompyuterda ular rasm tagida)
  onOpenSheet: () => void;
  onBookmark: () => void;
  onReport: () => void;
};

const iconBtn =
  "flex size-12 flex-none items-center justify-center rounded-xl border border-line bg-white text-ink hover:border-navy/30";

export const TestFooter = ({
  attempt,
  status,
  isFirst,
  isLast,
  finishing,
  saved,
  onPrev,
  onNext,
  onFinish,
  onOpenSheet,
  onBookmark,
  onReport,
}: Props) => {
  const { t } = useTranslation();
  return (
    <footer className="sticky bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-350 min-w-0 items-center gap-2 px-4 py-3 lg:gap-3 lg:px-6 lg:py-3.5 xl:px-10">
        {/* Mobil: saqlash, xabar, savollar ro'yxati */}
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? t("test.saved") : t("test.save")}
          onClick={onBookmark}
          className={cn(iconBtn, "lg:hidden", saved && "border-navy bg-navy text-white")}
        >
          <BookmarkIcon size={20} fill={saved ? "currentColor" : "none"} className={saved ? undefined : "text-bad"} />
        </button>
        <button
          type="button"
          aria-label={t("test.report")}
          aria-haspopup="dialog"
          onClick={onReport}
          className={cn(iconBtn, "lg:hidden")}
        >
          <FlagIcon size={20} />
        </button>
        <button
          type="button"
          onClick={onOpenSheet}
          aria-label={t("testUi.navigator")}
          aria-haspopup="dialog"
          className={cn(iconBtn, "lg:hidden")}
        >
          <GridIcon size={20} />
        </button>

        <button
          type="button"
          onClick={onPrev}
          disabled={isFirst}
          className="flex h-11 flex-none items-center gap-1.5 rounded-xl border border-line bg-white px-5 text-sm font-bold text-ink hover:border-navy/30 disabled:opacity-50 max-lg:hidden"
        >
          <ChevronLeftIcon size={16} />
          {t("test.prev")}
        </button>

        <span className="mx-auto flex min-w-0 flex-wrap justify-center gap-x-1.5 gap-y-0.5 text-sm font-semibold text-muted max-lg:hidden">
          {status ?? <TestCounts attempt={attempt} />}
        </span>

        {isLast ? (
          <button
            type="button"
            onClick={onFinish}
            disabled={finishing}
            className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-navy px-6 text-sm font-extrabold text-white disabled:opacity-60 lg:flex-none"
          >
            <CheckIcon size={16} />
            {finishing ? t("test.finishing") : t("test.finish")}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="btn-hover flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-navy px-6 text-sm font-extrabold text-white lg:flex-none"
          >
            {t("test.next")}
            <ChevronRightIcon size={16} />
          </button>
        )}
      </div>
    </footer>
  );
};
