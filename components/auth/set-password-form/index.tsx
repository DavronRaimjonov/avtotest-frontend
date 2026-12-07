"use client";

import { useTranslation } from "react-i18next";
import { CheckIcon, ClockIcon } from "@/components/ui/icons";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { useAppForm } from "@/hooks/useAppForm";
import { cn } from "@/lib/helpers";
import { useSetPasswordMutation, useTelegramCompleteMutation } from "@/request/mutation";
import { setPasswordSchema } from "@/schema/auth/auth.schema";
import { useAuthStore } from "@/store/auth.store";
import { authInput } from "../styles";
import { SubmitButton } from "../submit-button";

// "+998901234567" → "+998 90 *** ** 67"
const maskPhone = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  if (d.length !== 12 || !d.startsWith("998")) return phone;
  return `+998 ${d.slice(3, 5)} *** ** ${d.slice(10)}`;
};

// Parol talablari (kamida 8 belgi, harf va raqam) — yozilayotganda yashil bo'ladi
const RULES = [
  { key: "loginUi.ruleLength", test: (v: string) => v.length >= 8 },
  { key: "loginUi.ruleMix", test: (v: string) => /\p{L}/u.test(v) && /\d/.test(v) },
] as const;

// "Parol o'ylab toping" (parol + takrorlash). Ikki holat:
// - telegramPending bor — Telegram orqali ro'yxatdan o'tish: ixtiyoriy, "O'tkazib yuborish" → telegram/complete parolsiz (tokenlar shu yerda)
// - yo'q — kirgan, lekin paroli yo'q eski akkaunt: set-password, "Keyinroq" bilan
export const SetPasswordForm = () => {
  const { t } = useTranslation();
  const finishLogin = useAuthStore((s) => s.finishLogin);
  const pending = useAuthStore((s) => s.telegramPending);
  const { values, errors, setField, handleSubmit } = useAppForm(setPasswordSchema, { password: "", repeat: "" });
  const setPassword = useSetPasswordMutation();
  const complete = useTelegramCompleteMutation();
  const isPending = setPassword.isPending || complete.isPending;
  const name = pending?.firstName?.trim();
  const phone = pending?.phone ? maskPhone(pending.phone) : null;

  const submit = handleSubmit(({ password }) => {
    if (pending) complete.mutate({ token: pending.token, password });
    else setPassword.mutate(password);
  });

  return (
    <>
      <div className="flex flex-col gap-4">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-ok-bg text-ok-text lg:size-20">
          <CheckIcon size={30} strokeWidth={2.6} />
        </span>
        <div className="flex flex-col gap-2">
          <h1 id="auth-title" className="m-0 text-[26px] leading-tight font-extrabold tracking-tight lg:text-[32px]">
            {t("loginUi.titles.setPassword")}
          </h1>
          <p className="m-0 text-base leading-relaxed text-muted lg:text-lg">
            {pending
              ? [
                  name ? `${name}, ` : "",
                  phone ? t("loginUi.confirmedPhone", { phone }) : t("loginUi.confirmed"),
                  " ",
                  t("loginUi.nextTime"),
                ].join("")
              : t("auth.createPassword.hint")}
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <FormField label={t("auth.password")} htmlFor="set-password" error={errors.password}>
          <PasswordInput
            id="set-password"
            autoComplete="new-password"
            autoFocus
            value={values.password}
            onChange={(e) => setField("password", e.target.value)}
            invalid={!!errors.password}
            className={authInput}
          />
        </FormField>
        <FormField label={t("auth.createPassword.repeat")} htmlFor="set-password-repeat" error={errors.repeat}>
          <PasswordInput
            id="set-password-repeat"
            autoComplete="new-password"
            value={values.repeat}
            onChange={(e) => setField("repeat", e.target.value)}
            invalid={!!errors.repeat}
            className={authInput}
          />
        </FormField>

        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" aria-label={t("auth.passwordHint")}>
          {RULES.map((rule) => {
            const ok = rule.test(values.password);
            return (
              <li key={rule.key} className={cn("flex items-center gap-2 text-[15px] font-bold", ok ? "text-ok-text" : "text-subtle")}>
                <CheckIcon size={16} strokeWidth={2.6} className={ok ? undefined : "opacity-40"} />
                {t(rule.key)}
              </li>
            );
          })}
        </ul>

        <SubmitButton pending={isPending} pendingText={t("common.sending")} icon={<CheckIcon size={20} />}>
          {t("loginUi.saveAndLogin")}
        </SubmitButton>
        {pending ? (
          <button
            type="button"
            onClick={() => complete.mutate({ token: pending.token })}
            disabled={isPending}
            className="-mt-1 flex h-11 items-center justify-center gap-2 rounded-2xl text-[15px] font-bold text-muted hover:bg-white"
          >
            {t("loginUi.skipPassword")}
          </button>
        ) : (
          <button
            type="button"
            onClick={finishLogin}
            disabled={isPending}
            className="-mt-1 flex h-11 items-center justify-center gap-2 rounded-2xl text-[15px] font-bold text-muted hover:bg-white"
          >
            <ClockIcon size={16} />
            {t("auth.createPassword.later")}
          </button>
        )}
      </form>
    </>
  );
};
