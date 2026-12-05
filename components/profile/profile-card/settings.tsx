"use client";

import { useTranslation } from "react-i18next";
import type { User } from "@/@types";
import { daysUntil, toDayKey } from "@/components/ui/calendar";
import { DatePicker } from "@/components/ui/date-picker";
import { TelegramIcon, XIcon } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { useStudyPlanQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { useUpdateSettingsMutation } from "@/request/mutation";
import { useAuthStore } from "@/store/auth.store";
import { ActionButton, Row } from "./row";

// Profil sozlamalari: imtihon sanasi va Telegram kunlik eslatma (API-app.md 2.6.4, PATCH /me)

export const EXAM_DATE_ANCHOR = "exam-date";
const EXAM_DATE_INPUT = "exam-date-input";

// Bugundan 1 yilgacha (backend ham shuni tekshiradi — INVALID_EXAM_DATE)
export const examDateRange = () => {
  const now = new Date();
  const max = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
  return { min: toDayKey(now), max: toDayKey(max) };
};

const HOURS = Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${String(h).padStart(2, "0")}:00` }));

// Imtihon sanasi: dizaynli kalendar (tanlanganda darhol saqlanadi), ostida "Imtihongacha N kun",
// sana bo'lsa "O'chirish" (→ null). Bosh paneldan /profile#exam-date bilan ochiladi
export const ExamDateRow = ({ me }: { me: User }) => {
  const { t } = useTranslation();
  const current = me.examDate ?? null;
  const update = useUpdateSettingsMutation();
  const { min, max } = examDateRange();
  const left = current ? daysUntil(current) : null;

  return (
    <li
      id={EXAM_DATE_ANCHOR}
      className="flex min-h-13 scroll-mt-24 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-2.5"
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <label htmlFor={EXAM_DATE_INPUT} className="text-sm font-extrabold text-ink">
          {t("profile.examDate")}
        </label>
        <span className={left !== null && left >= 0 ? "text-xs font-bold text-navy-2" : "text-xs text-muted"}>
          {left === null
            ? t("profile.examDateHint")
            : left > 0
              ? t("examPrompt.selected", { count: left })
              : left === 0
                ? t("examPrompt.selectedToday")
                : t("plan.examPassed")}
        </span>
      </span>
      <span className="flex items-center gap-2 max-sm:w-full">
        <DatePicker
          id={EXAM_DATE_INPUT}
          label={t("profile.examDate")}
          value={current}
          min={min}
          max={max}
          disabled={update.isPending}
          onChange={(examDate) => examDate !== current && update.mutate({ examDate })}
          align="right"
          className="w-44 max-sm:min-w-0 max-sm:flex-1"
        />
        {current && (
          <button
            type="button"
            disabled={update.isPending}
            onClick={() => update.mutate({ examDate: null })}
            aria-label={t("profile.examDateClear")}
            title={t("profile.examDateClear")}
            className="flex size-10 flex-none items-center justify-center rounded-xl border border-line bg-white text-bad-text hover:border-bad-line hover:bg-bad-bg disabled:opacity-60"
          >
            <XIcon size={16} />
          </button>
        )}
      </span>
    </li>
  );
};

// Kunlik eslatma: yoqish/o'chirish + soat (0–23, Toshkent vaqti). Telegram ulanmagan bo'lsa tugma o'chirilgan
// va "Eslatma uchun Telegram'ni ulang" + ulash tugmasi (Mini App'da va Telegram kirish o'chirilganda — faqat matn)
export const ReminderRow = ({ me }: { me: User }) => {
  const { t } = useTranslation();
  const openLogin = useAuthStore((s) => s.openLogin);
  const telegramOff = useAuthStore((s) => s.telegramOff);
  const miniApp = useAuthStore((s) => s.miniApp);
  const { data: plan } = useStudyPlanQuery();
  const update = useUpdateSettingsMutation();
  const available = me.hasTelegram && plan?.reminder.available !== false;
  const enabled = available && (me.reminderEnabled ?? false);
  const hour = me.reminderHour ?? 19;

  return (
    <Row label={t("profile.reminder")}>
      {available ? (
        enabled && (
          <Select
            id="profile-reminder-hour"
            label={t("profile.reminderHour")}
            value={String(hour)}
            onChange={(v) => update.mutate({ reminderHour: Number(v) })}
            options={HOURS}
            className="w-32"
          />
        )
      ) : (
        <>
          <span className="text-muted">{t("profile.reminderNeedsTelegram")}</span>
          {!miniApp && !telegramOff && (
            <ActionButton onClick={() => openLogin(undefined, "telegramLink")}>
              <TelegramIcon size={16} />
              {t("settings.link")}
            </ActionButton>
          )}
        </>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={t("profile.reminder")}
        disabled={!available || update.isPending}
        onClick={() => update.mutate({ reminderEnabled: !enabled, ...(!enabled && { reminderHour: hour }) })}
        className={cn(
          "flex h-8 w-14 flex-none items-center rounded-full p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-not-allowed disabled:opacity-60",
          enabled ? "bg-navy" : "bg-soft",
        )}
      >
        <span className={cn("size-6 rounded-full bg-white shadow-card transition-transform", enabled && "translate-x-6")} />
      </button>
    </Row>
  );
};
