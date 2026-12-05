"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";

export type SelectOption<T extends string> = { value: T; label: string; icon?: React.ReactNode };

type Props<T extends string> = {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  id?: string;
  label?: string;
  icon?: React.ReactNode;
  align?: "left" | "right";
  className?: string;
};

// Dizayndagi select: oq "pill" tugma + pastdan ochiladigan ro'yxat (brauzerning oddiy <select> i o'rniga).
// Klaviatura: ↑/↓ — tanlash, Enter/Space — tasdiqlash, Esc — yopish
export function Select<T extends string>({ value, options, onChange, id, label, icon, align = "right", className }: Props<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  const pick = (v: T) => {
    onChange(v);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(options[active].value);
    } else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex h-11 w-full items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[15px] font-bold text-ink transition-colors hover:border-pale focus-visible:ring-2 focus-visible:ring-navy-2 focus-visible:outline-none",
          open && "border-navy-2",
        )}
      >
        {icon ?? current.icon}
        <span className="flex-1 truncate text-left">{current.label}</span>
        <ChevronDownIcon size={16} className={cn("flex-none text-subtle transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className={cn(
            "absolute top-[calc(100%+6px)] z-40 m-0 flex min-w-full animate-fade-in list-none flex-col gap-0.5 rounded-2xl border border-line bg-white p-1.5 shadow-float",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(o.value)}
                className={cn(
                  "flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-3 text-sm font-bold whitespace-nowrap",
                  i === active && "bg-bg",
                  selected ? "text-navy" : "text-slate",
                )}
              >
                {o.icon}
                <span className="flex-1">{o.label}</span>
                {selected && <CheckIcon size={16} className="text-navy-2" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
