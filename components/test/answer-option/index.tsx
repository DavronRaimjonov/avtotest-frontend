"use client";

import { useTranslation } from "react-i18next";
import { CheckIcon, XIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";

// idle — tanlanmagan; selected — imtihon rejimida tanlangan (to'g'ri/xato ko'rsatilmaydi)
export type OptionState = "idle" | "selected" | "correct" | "wrong";

type Props = {
  optionKey: string;
  text: string;
  state: OptionState;
  size?: "sm" | "md";
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
};

const box: Record<OptionState, string> = {
  idle: "bg-white border-line",
  selected: "bg-tint-blue border-navy",
  correct: "bg-ok-bg border-ok animate-pop",
  wrong: "bg-bad-bg border-bad animate-shake",
};

const keyBox: Record<OptionState, string> = {
  idle: "bg-bg text-slate",
  selected: "bg-navy text-white",
  correct: "bg-ok text-white",
  wrong: "bg-bad text-white",
};

// Javob varianti: chapda F1/F2 tugmasi, o'ngda to'g'ri/xato belgisi
export const AnswerOption = ({
  optionKey,
  text,
  state,
  size = "md",
  disabled,
  onClick,
  className,
  style,
}: Props) => {
  const { t } = useTranslation();
  return (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    style={style}
    className={cn(
      "flex w-full items-center gap-3 border-[1.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy text-left font-semibold text-ink transition-[transform,border-color,background] hover:translate-x-0.75 disabled:cursor-default disabled:hover:translate-x-0",
      size === "md" ? "min-h-14 gap-3 rounded-2xl px-3.5 py-3 text-[15px] lg:min-h-16 lg:gap-4 lg:px-5 lg:text-base" : "min-h-12 rounded-xl px-3.5 py-2.5 text-sm",
      box[state],
      className,
    )}
  >
    <span
      className={cn(
        "flex flex-none items-center justify-center font-extrabold transition-colors",
        size === "md" ? "h-8 w-9.5 rounded-[9px] text-xs lg:h-9 lg:w-11 lg:rounded-xl lg:text-sm" : "h-6.5 w-7.5 rounded-[7px] text-xs",
        keyBox[state],
      )}
    >
      {optionKey}
    </span>
    <span className="min-w-0 flex-1 leading-normal break-words">{text}</span>
    {state === "correct" && <CheckIcon size={20} className="flex-none animate-fade-in text-ok-text" aria-label={t("test.correctAnswer")} />}
    {state === "wrong" && <XIcon size={20} className="flex-none animate-fade-in text-bad-text" aria-label={t("test.wrongAnswer")} />}
  </button>
  );
};
