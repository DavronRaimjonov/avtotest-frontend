"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { LoginBody } from "@/@types";
import { ArrowRightIcon, LoginIcon, TelegramIcon } from "@/components/ui/icons";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { notifyApiError } from "@/generics/notification";
import { useAppForm } from "@/hooks/useAppForm";
import { getErrorCode, getErrorMessage, toPhone } from "@/lib/helpers";
import { login } from "@/request/auth";
import { completeAuth } from "@/request/mutation";
import { loginSchema } from "@/schema/auth/auth.schema";
import { useAuthStore } from "@/store/auth.store";
import { authInput, telegramBtn } from "../styles";
import { SubmitButton } from "../submit-button";

// Telefon + parol. Xatolar formaning o'zida (har biri o'z matni bilan):
// PHONE_NOT_REGISTERED → "Telegram orqali ro'yxatdan o'tish", PASSWORD_NOT_SET → "Telegram orqali kirish",
// INVALID_CREDENTIALS → "Parol noto'g'ri" + "Parolni unutdim?", ACCOUNT_BLOCKED.
// TOO_MANY_ATTEMPTS (429, ko'p noto'g'ri parol — 15 daqiqa qulf) — kutish vaqti bilan formada, "Parolni unutdim?" qoladi.
// Qolganlari (boshqa 429, tarmoq) — toast
const INLINE = ["PHONE_NOT_REGISTERED", "PASSWORD_NOT_SET", "INVALID_CREDENTIALS", "ACCOUNT_BLOCKED"] as const;
type InlineCode = (typeof INLINE)[number];
const isInline = (code: string | undefined): code is InlineCode => INLINE.some((c) => c === code);

export const LoginForm = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const setView = useAuthStore((s) => s.setView);
  const telegramOff = useAuthStore((s) => s.telegramOff);
  const { values, errors, setField, handleSubmit } = useAppForm(loginSchema, { phone: "", password: "" });
  const { mutate, isPending, error, reset } = useMutation({
    mutationKey: ["auth", "login"],
    mutationFn: (body: LoginBody) => login(body),
    onSuccess: (res) => completeAuth(queryClient, res),
    onError: (err) => {
      const errCode = getErrorCode(err);
      if (!isInline(errCode) && errCode !== "TOO_MANY_ATTEMPTS") notifyApiError(err);
    },
  });
  const code = getErrorCode(error);
  const inline = isInline(code) ? code : null;
  // Raqam bilan bog'liq xato — telefon maydoni qizil, parol bilan bog'liq — parol maydoni
  const phoneBad = inline === "PHONE_NOT_REGISTERED" || inline === "PASSWORD_NOT_SET";
  const forgot = () => setView("forgot", { phone: values.phone.trim() });

  return (
    <form
      onSubmit={handleSubmit((data) => mutate({ phone: toPhone(data.phone), password: data.password }))}
      className="flex flex-col gap-5"
      noValidate
    >
      <FormField label={t("loginUi.phone")} htmlFor="login-phone" error={errors.phone}>
        <PhoneInput
          id="login-phone"
          value={values.phone}
          onChange={(v) => {
            setField("phone", v);
            reset();
          }}
          invalid={!!errors.phone || phoneBad}
          className={authInput}
        />
      </FormField>

      {inline && inline !== "INVALID_CREDENTIALS" && (
        <div role="alert" className="flex flex-col gap-2 rounded-2xl bg-bad-bg px-5 py-4">
          <p className="m-0 text-[15px] leading-snug font-semibold text-bad-text">{t(`loginUi.errors.${inline}`)}</p>
          {inline !== "ACCOUNT_BLOCKED" && !telegramOff && (
            <button
              type="button"
              onClick={() => setView("telegram")}
              className="flex w-fit items-center gap-1.5 text-[15px] font-bold text-navy-2 hover:underline"
            >
              <ArrowRightIcon size={15} />
              {inline === "PHONE_NOT_REGISTERED" ? t("auth.registerWithTelegram") : t("auth.telegram.button")}
            </button>
          )}
        </div>
      )}

      {code === "TOO_MANY_ATTEMPTS" && (
        <p role="alert" className="m-0 rounded-2xl bg-bad-bg px-5 py-4 text-[15px] leading-snug font-semibold text-bad-text">
          {getErrorMessage(error)}
        </p>
      )}

      <FormField
        label={t("auth.password")}
        htmlFor="login-password"
        error={errors.password ?? (inline === "INVALID_CREDENTIALS" ? t("loginUi.errors.INVALID_CREDENTIALS") : undefined)}
      >
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={values.password}
          onChange={(e) => {
            setField("password", e.target.value);
            if (inline === "INVALID_CREDENTIALS") reset();
          }}
          invalid={!!errors.password || inline === "INVALID_CREDENTIALS"}
          className={authInput}
        />
      </FormField>

      <button type="button" onClick={forgot} className="-mt-2 self-end text-[15px] font-bold text-navy-2 hover:underline">
        {t("loginUi.forgot")}
      </button>

      <SubmitButton pending={isPending} pendingText={t("auth.loggingIn")} icon={<LoginIcon size={20} />}>
        {t("auth.submitLogin")}
      </SubmitButton>

      {!telegramOff && (
        <>
          <div className="flex items-center gap-3 text-[15px] text-subtle">
            <span className="h-px flex-1 bg-line" />
            {t("loginUi.noAccount")}
            <span className="h-px flex-1 bg-line" />
          </div>
          <button type="button" onClick={() => setView("telegram")} className={telegramBtn}>
            <TelegramIcon size={22} />
            {t("loginUi.viaTelegram")}
          </button>
        </>
      )}
    </form>
  );
};
