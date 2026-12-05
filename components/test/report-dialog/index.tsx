"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ReportCategory } from "@/@types";
import { SendIcon, XIcon } from "@/components/ui/icons";
import { REPORT_MAX, REPORT_MIN } from "@/lib/constants";
import { cn } from "@/lib/helpers";
import { useReportMutation } from "@/request/mutation";
import { reportSchema } from "@/schema/report/report.schema";
import { Modal } from "../modal";

// Xato turi chiplari — backendga `category` bo'lib boradi (ixtiyoriy)
const CATEGORIES: ReportCategory[] = ["wrong_answer", "image", "translation", "other"];

// "Savolda xato bormi?" — POST /questions/:id/report ({ message, category? }, 3–1000 belgi). Faqat kirganlarga (ota tekshiradi)
export const ReportDialog = ({ questionId, onClose }: { questionId: number; onClose: () => void }) => {
  const { t } = useTranslation();
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [text, setText] = useState("");
  const report = useReportMutation();

  const parsed = reportSchema.safeParse({ message: text });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.success || report.isPending) return;
    const body = category ? { ...parsed.data, category } : parsed.data;
    report.mutate({ questionId, body }, { onSuccess: onClose });
  };

  return (
    <Modal labelledBy="report-title" describedBy="report-text" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 id="report-title" className="m-0 text-lg font-extrabold tracking-tight lg:text-xl">
            {t("reportUi.title")}
          </h2>
          <p id="report-text" className="m-0 text-sm text-muted">
            {t("reportUi.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t("reportUi.reasonLabel")}>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(category === c ? null : c)}
              className={cn(
                "h-10 rounded-full px-3.5 text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
                category === c ? "bg-navy text-white" : "bg-bg text-slate hover:bg-soft",
              )}
            >
              {t(`report.category.${c}`)}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="report-message" className="sr-only">
            {t("reportUi.messageLabel")}
          </label>
          <textarea
            id="report-message"
            data-autofocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={REPORT_MAX}
            rows={4}
            placeholder={t("test.reportPlaceholder")}
            aria-describedby="report-hint"
            className="resize-y rounded-2xl border border-line px-4 py-3 text-base outline-none focus:border-navy sm:text-sm"
          />
          <span id="report-hint" className="text-xs text-muted">
            {t("reportUi.hint", { min: REPORT_MIN, max: REPORT_MAX })}
          </span>
        </div>

        <div className="grid gap-2.5 min-[360px]:grid-cols-2">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-bold text-ink hover:border-navy/30"
          >
            <XIcon size={16} />
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={!parsed.success || report.isPending}
            className="flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-navy px-3 text-sm font-bold text-white disabled:opacity-50"
          >
            <SendIcon size={16} />
            {report.isPending ? t("common.sending") : t("common.send")}
          </button>
        </div>
      </form>
    </Modal>
  );
};
