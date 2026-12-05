"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/test/modal";
import { Calendar, daysUntil } from "@/components/ui/calendar";
import { CalendarIcon, CheckIcon, ClockIcon } from "@/components/ui/icons";
import { useMeQuery } from "@/hooks/useQuery";
import { useUpdateSettingsMutation } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { examDateRange } from "../profile-card/settings";

// "Hali bilmayman" bosilsa — 7 kun so'ralmaydi (shu brauzerda)
const DISMISS_KEY = "exam_date_prompt_until";
const DISMISS_DAYS = 7;
// Sahifa ochilgach biroz kutib chiqadi (birinchi ekranni to'sib qo'ymasin)
const DELAY_MS = 1200;

const dismissedNow = () => {
  try {
    return Number(localStorage.getItem(DISMISS_KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
};

const dismiss = () => {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86_400_000));
  } catch {}
};

// Kirgan foydalanuvchida imtihon sanasi yo'q bo'lsa (me.examDate === null) — "Imtihoningiz qachon?" oynasi.
// Sana bor bo'lsa yoki backend bu maydonni hali qaytarmasa (undefined) — so'ralmaydi.
// Saqlangach me.examDate to'ladi va oyna o'zi yopiladi. Sanani keyin Profil → "Imtihon sanasi" da o'zgartiradi
export const ExamDatePrompt = () => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const { data: me } = useMeQuery();
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const update = useUpdateSettingsMutation();
  const needed = hasSession && me?.examDate === null;

  useEffect(() => {
    if (!needed || dismissedNow()) return;
    const timer = setTimeout(() => setReady(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [needed]);

  if (!needed || !ready || closed) return null;

  const later = () => {
    dismiss();
    setClosed(true);
  };
  const { min, max } = examDateRange();
  const left = date ? daysUntil(date) : null;

  return (
    <Modal labelledBy="exam-prompt-title" describedBy="exam-prompt-text" onClose={later} className="max-w-110 gap-4">
      <div className="flex items-start gap-3.5">
        <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-tint-blue text-navy-2">
          <CalendarIcon size={24} />
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="exam-prompt-title" className="m-0 text-xl font-extrabold tracking-tight">
            {t("examPrompt.title")}
          </h2>
          <p id="exam-prompt-text" className="m-0 text-[15px] leading-relaxed text-muted">
            {t("examPrompt.text")}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-line p-3">
        <Calendar value={date} onChange={setDate} min={min} max={max} />
      </div>

      <p className="m-0 flex min-h-6 items-center gap-2 text-sm font-bold text-navy-2" aria-live="polite">
        {left !== null && (
          <>
            <ClockIcon size={16} />
            {left === 0 ? t("examPrompt.selectedToday") : t("examPrompt.selected", { count: left })}
          </>
        )}
      </p>

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={later}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-line bg-white font-bold text-slate hover:bg-bg"
        >
          <ClockIcon size={18} />
          {t("examPrompt.later")}
        </button>
        <button
          type="button"
          disabled={!date || update.isPending}
          onClick={() => date && update.mutate({ examDate: date })}
          className="btn-hover flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-navy font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckIcon size={18} />
          {update.isPending ? t("profile.saving") : t("examPrompt.save")}
        </button>
      </div>
      <p className="m-0 text-center text-xs text-subtle">{t("examPrompt.hint")}</p>
    </Modal>
  );
};
