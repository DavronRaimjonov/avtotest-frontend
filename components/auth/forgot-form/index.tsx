"use client";

import { useTranslation } from "react-i18next";
import { SendIcon } from "@/components/ui/icons";
import { FormField } from "@/components/ui/form-field";
import { PhoneInput } from "@/components/ui/phone-input";
import { useAppForm } from "@/hooks/useAppForm";
import { useForgotPasswordMutation } from "@/request/mutation";
import { forgotSchema } from "@/schema/auth/auth.schema";
import { useAuthStore } from "@/store/auth.store";
import { authInput } from "../styles";
import { SubmitButton } from "../submit-button";

// Parolni tiklash: telefon raqami → kod Telegram botga keladi
export const ForgotForm = () => {
  const { t } = useTranslation();
  const phone = useAuthStore((s) => s.phone);
  const { values, errors, setField, handleSubmit } = useAppForm(forgotSchema, { phone });
  const { mutate, isPending } = useForgotPasswordMutation();

  return (
    <form onSubmit={handleSubmit((data) => mutate(data.phone))} className="flex flex-col gap-5" noValidate>
      <FormField label={t("loginUi.phone")} htmlFor="forgot-phone" error={errors.phone}>
        <PhoneInput
          id="forgot-phone"
          autoFocus
          value={values.phone}
          onChange={(v) => setField("phone", v)}
          invalid={!!errors.phone}
          className={authInput}
        />
      </FormField>
      <SubmitButton pending={isPending} pendingText={t("common.sending")} icon={<SendIcon size={20} />}>
        {t("auth.submitForgot")}
      </SubmitButton>
    </form>
  );
};
