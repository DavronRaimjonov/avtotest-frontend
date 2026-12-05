"use client";

import Image from "next/image";
import { canOptimizeImage } from "@/lib/image";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { HardQuestionItem, HardStatus } from "@/@types";
import { QuestionDetails } from "@/components/question-list/question-details";
import { focusRing, Segmented } from "@/components/tests-hub/parts";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, ImageIcon } from "@/components/ui/icons";
import { cn } from "@/lib/helpers";

type Filter = "all" | HardStatus;

// Filtr tartibi: hammasi / xato / yangi / o'zlashtirildi (mahalliy — backend 100 tagacha hammasini beradi)
const FILTERS: Filter[] = ["all", "wrong", "new", "mastered"];

const STATUS_BADGE: Record<HardStatus, string> = {
  mastered: "bg-ok-bg text-ok-text",
  wrong: "bg-bad-bg text-bad-text",
  new: "bg-soft text-muted",
};

// "Eng ko'p xato qilinadigan savollar" (dizayn 38): filtr, qatorlar (#id, matn, "72% xato qiladi", holat) va
// "Ko'rish" — javoblar, izoh (tarif bilan) va mnemonika (QuestionDetails)
export const HardList = ({ items }: { items: HardQuestionItem[] }) => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: items.length, mastered: 0, wrong: 0, new: 0 };
    for (const item of items) c[item.status] += 1;
    return c;
  }, [items]);
  const visible = filter === "all" ? items : items.filter((i) => i.status === filter);

  return (
    <section
      aria-labelledby="hard-list-title"
      className="flex min-w-0 flex-col rounded-3xl border border-line bg-white px-4 py-4 sm:px-5 lg:px-6 lg:py-5"
    >
      <div className="flex min-w-0 flex-col gap-3 border-b border-line pb-4 xl:flex-row xl:items-center xl:justify-between">
        <h2 id="hard-list-title" className="m-0 text-base font-extrabold text-ink sm:text-lg">
          {t("hard.listTitle")}
        </h2>
        <div className="-mx-1 min-w-0 overflow-x-auto px-1 pb-1 xl:pb-0">
          <Segmented
            label={t("hard.filter.label")}
            value={filter}
            onChange={setFilter}
            className="w-max min-w-full border border-line bg-white xl:min-w-0"
            itemClassName="min-h-10 px-3 text-[13px]"
            options={FILTERS.map((f) => ({
              value: f,
              label: `${f === "all" ? t("hard.filter.all") : t(`hard.status.${f}`)} · ${counts[f]}`,
            }))}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="m-0 px-2 py-8 text-center text-sm font-semibold text-muted">{t("hard.filterEmpty")}</p>
      ) : (
        <ul aria-label={t("hard.list")} className="m-0 flex list-none flex-col p-0">
          {visible.map((item) => (
            <HardRow key={item.question.id} item={item} />
          ))}
        </ul>
      )}

      <p className="m-0 border-t border-line pt-4 text-xs leading-snug text-muted">{t("hard.listNote")}</p>
    </section>
  );
};

const HardRow = ({ item }: { item: HardQuestionItem }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { question: q, status } = item;
  const panelId = `hard-${q.id}`;

  return (
    <li className="border-t border-line py-3.5 first:border-t-0 lg:py-4">
      <div className="flex min-w-0 items-start gap-3 sm:gap-4 lg:items-center">
        <span className="relative flex h-12 w-14 flex-none items-center justify-center overflow-hidden rounded-xl bg-soft text-subtle sm:h-14 sm:w-20">
          {q.imageUrl ? (
            <Image src={q.imageUrl} alt={t("hard.image")} fill unoptimized={!canOptimizeImage(q.imageUrl)} sizes="80px" className="object-contain" />
          ) : (
            <ImageIcon size={20} aria-hidden />
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-xs font-semibold text-muted tabular-nums">#{q.id}</span>
            <p className={cn("m-0 text-sm leading-snug font-bold break-words text-ink", !open && "line-clamp-2")}>
              {q.text}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:flex-none lg:flex-nowrap">
            <span className="inline-flex h-6 items-center rounded-full bg-bad-bg px-2.5 text-xs font-bold whitespace-nowrap text-bad-text tabular-nums">
              {t("hard.errorRate", { n: Math.round(item.errorRate) })}
            </span>
            <span
              className={cn(
                "inline-flex h-6 min-w-24 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-bold whitespace-nowrap",
                STATUS_BADGE[status],
              )}
            >
              {t(`hard.status.${status}`)}
              {status === "mastered" && <CheckIcon size={12} strokeWidth={2.8} aria-hidden />}
            </span>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={panelId}
              className={cn(
                "inline-flex h-10 items-center gap-1 rounded-xl px-2 text-sm font-bold whitespace-nowrap text-navy-2 hover:underline",
                focusRing,
              )}
            >
              {open ? t("hard.hide") : t("hard.view")}
              {open ? <ChevronDownIcon size={16} className="rotate-180" /> : <ChevronRightIcon size={16} />}
            </button>
          </div>
        </div>
      </div>
      {open && <QuestionDetails id={panelId} item={q} />}
    </li>
  );
};
