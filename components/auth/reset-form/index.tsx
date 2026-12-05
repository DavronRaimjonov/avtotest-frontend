"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyIcon } from "@/components/ui/icons";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { TextInput } from "@/components/ui/text-input";
import { useAppForm } from "@/hooks/useAppForm";
import { OTP_LENGTH } from "@/lib/constants";
import { cn, formatPhone, toPhone } from "@/lib/helpers";
import { useForgotPasswordMutation, useResetPasswordMutation } from "@/request/mutation";
import { resetSchema } from "@/schema/auth/auth.schema";
import { useAuthStore } from "@/store/auth.store";
import { ResendCode } from "../resend-code";
import { authInput } from "../styles";
import { SubmitButton } from "../submit-button";

// Telegram botga kelgan kod + yangi parol → tizimga kiradi (boshqa qurilmalar chiqariladi).
// Xatolar (INVALID_OTP, OTP_ATTEMPTS_EXHAUSTED) — toast
export const ResetForm = () => {
  const { t } = useTranslation();
  const phone = useAuthStore((s) => s.phone);
  const setView = useAuthStore((s) => s.setView);
  const { values, errors, setField, handleSubmit } = useAppForm(resetSchema, { code: "", newPassword: "" });
  const reset = useResetPasswordMutation();
  const resend = useForgotPasswordMutation();

  return (
    <form
      onSubmit={handleSubmit((data) => reset.mutate({ phone: toPhone(phone), ...data }))}
      className="flex flex-col gap-5"
      noValidate
    >
      <FormField label={t("loginUi.phone")} htmlFor="reset-phone">
        <div className="flex items-center gap-3">
          <TextInput id="reset-phone" value={formatPhone(toPhone(phone))} readOnly className={cn(authInput, "bg-bg")} />
          <button
            type="button"
            onClick={() => setView("forgot", { phone })}
            className="flex-none text-sm font-bold text-navy-2 hover:underline"
          >
            {t("loginUi.changePhone")}
          </button>
        </div>
      </FormField>
      <FormField label={t("loginUi.telegramCode")} htmlFor="reset-code" error={errors.code}>
        <CodeBoxes id="reset-code" value={values.code} onChange={(v) => setField("code", v)} invalid={!!errors.code} />
      </FormField>
      <FormField label={t("auth.newPassword")} htmlFor="reset-password" error={errors.newPassword}>
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          placeholder={t("loginUi.passwordPlaceholder")}
          value={values.newPassword}
          onChange={(e) => setField("newPassword", e.target.value)}
          invalid={!!errors.newPassword}
          className={authInput}
        />
      </FormField>
      <SubmitButton pending={reset.isPending} pendingText={t("common.sending")} icon={<KeyIcon size={20} />}>
        {t("loginUi.updatePassword")}
      </SubmitButton>
      <ResendCode onResend={() => resend.mutate(phone)} pending={resend.isPending} />
    </form>
  );
};

// Kod kataklari: ko'rinishda OTP_LENGTH ta katak, ostida bitta haqiqiy input (klaviatura, joylashtirish,
// telefonda kodni avtomatik taklif qilish ishlaydi). Faol katak — to'q hoshiyali
const CodeBoxes = ({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid: boolean;
}) => {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, OTP_LENGTH - 1);
  return (
    <div className="relative w-fit">
      <div className="flex gap-2 sm:gap-3" aria-hidden="true">
        {Array.from({ length: OTP_LENGTH }, (_, i) => (
          <span
            key={i}
            className={cn(
              "flex size-12 items-center justify-center rounded-2xl border-[1.5px] bg-white text-2xl font-extrabold text-ink tabular-nums sm:size-14 lg:size-16 lg:text-[26px]",
              invalid ? "border-bad" : focused && i === active ? "border-navy" : "border-line",
            )}
          >
            {value[i] ?? ""}
          </span>
        ))}
      </div>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={OTP_LENGTH}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent opacity-0"
      />
    </div>
  );
};
