"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TestLang, User } from "@/@types";
import { Card, PlannedBadge } from "@/components/dashboard/ui";
import { initialsOf } from "@/components/layout/user-avatar";
import { FormField } from "@/components/ui/form-field";
import { CheckIcon, GlobeIcon, KeyIcon, LogoutIcon, PencilIcon, TelegramIcon, XIcon } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { TextInput } from "@/components/ui/text-input";
import { useAppForm } from "@/hooks/useAppForm";
import { useLang } from "@/hooks/useLang";
import { TEST_LANGS } from "@/lib/constants";
import { formatPhone } from "@/lib/helpers";
import { useLogoutMutation, useUnlinkTelegramMutation, useUpdateMeMutation } from "@/request/mutation";
import { profileSchema } from "@/schema/profile/profile.schema";
import { useAuthStore } from "@/store/auth.store";
import { ActionButton, Row } from "./row";
import { EXAM_DATE_ANCHOR, ExamDateRow, ReminderRow } from "./settings";

export const fullName = (me?: Pick<User, "firstName" | "lastName"> | null) =>
  [me?.firstName, me?.lastName].filter(Boolean).join(" ");

// Interfeys va test tili: ilova bilan bitta (useLang profilga ham yozadi)
const LANG_LABELS: Record<TestLang, string> = {
  uzb: "O‘zbekcha (lotin)",
  uzc: "Ўзбекча (кирилл)",
  ru: "Русский",
  kk: "Қазақша",
};

// Profil va sozlamalar: avatar, ism, telefon · @username; qatorlar — ism (tahrirlash), til, Telegram (ulash/uzish),
// parol (almashtirish yoki yaratish), imtihon sanasi, kunlik eslatma, rejadagilar (🕓) va "Hisobdan chiqish".
// Mini App ichida Telegram ulash/uzish va chiqish yo'q (foydalanuvchi = Telegram akkaunti)
export const ProfileCard = ({ me }: { me: User }) => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const openLogin = useAuthStore((s) => s.openLogin);
  const telegramOff = useAuthStore((s) => s.telegramOff);
  const miniApp = useAuthStore((s) => s.miniApp);
  const logout = useLogoutMutation();
  const unlink = useUnlinkTelegramMutation();
  const { lang, setLang } = useLang();
  const name = fullName(me) || t("common.user");
  // /profile#exam-date (bosh paneldagi "Imtihon sanasini kiriting"): profil yuklangach qatorga o'tib, sanani fokuslaydi
  useEffect(() => {
    if (window.location.hash !== `#${EXAM_DATE_ANCHOR}`) return;
    const row = document.getElementById(EXAM_DATE_ANCHOR);
    row?.scrollIntoView({ block: "center" });
    row?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus({ preventScroll: true });
  }, []);
  const contact = [me.phone && formatPhone(me.phone), me.telegramUsername && `@${me.telegramUsername}`].filter(Boolean).join(" · ");

  return (
    <Card className="flex min-w-0 flex-col gap-1 p-4 sm:p-6">
      <div className="flex items-center gap-4 pb-2">
        <span className="relative flex size-14 flex-none items-center justify-center overflow-hidden rounded-full bg-accent text-lg font-extrabold text-navy sm:size-16 sm:text-xl">
          {me.avatarUrl ? (
            <Image src={me.avatarUrl} alt="" fill unoptimized referrerPolicy="no-referrer" className="object-cover" />
          ) : (
            initialsOf(me.firstName, me.lastName)
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="m-0 truncate text-lg font-extrabold tracking-tight sm:text-xl">{name}</h2>
          {contact && <span className="truncate text-[13px] text-muted sm:text-sm">{contact}</span>}
        </div>
      </div>

      <ul className="m-0 flex list-none flex-col p-0">
        <Row label={t("settings.name")}>
          {editing ? null : (
            <>
              <span className="max-w-40 truncate text-muted">{name}</span>
              <ActionButton onClick={() => setEditing(true)}>
                <PencilIcon size={16} />
                {t("settings.change")}
              </ActionButton>
            </>
          )}
        </Row>
        {editing && (
          <li className="border-b border-line pb-4">
            <EditForm me={me} onDone={() => setEditing(false)} />
          </li>
        )}

        <Row label={t("settings.lang")} htmlFor="profile-lang">
          <Select
            id="profile-lang"
            label={t("settings.lang")}
            value={lang}
            onChange={setLang}
            icon={<GlobeIcon size={17} className="flex-none text-navy-2" />}
            options={TEST_LANGS.map((l) => ({ value: l.value, label: LANG_LABELS[l.value] }))}
            className="w-48 max-w-full"
          />
        </Row>

        <Row label="Telegram">
          <span className="text-muted">{me.hasTelegram ? t("settings.linked") : t("settings.notLinked")}</span>
          {!miniApp &&
            (me.hasTelegram ? (
              <ActionButton danger disabled={unlink.isPending} onClick={() => unlink.mutate()}>
                <XIcon size={16} />
                {t("settings.unlink")}
              </ActionButton>
            ) : (
              !telegramOff && (
                <ActionButton onClick={() => openLogin(undefined, "telegramLink")}>
                  <TelegramIcon size={16} />
                  {t("settings.link")}
                </ActionButton>
              )
            ))}
        </Row>

        <Row label={t("auth.password")}>
          {me.hasPassword ? (
            <>
              <span aria-hidden="true" className="tracking-[0.3em] text-muted">
                ••••••••
              </span>
              <ActionButton onClick={() => openLogin(undefined, "change")}>
                <KeyIcon size={16} />
                {t("settings.replace")}
              </ActionButton>
            </>
          ) : (
            <ActionButton onClick={() => openLogin(undefined, "setPassword")}>
              <KeyIcon size={16} />
              {t("auth.setPassword")}
            </ActionButton>
          )}
        </Row>

        {/* Rejada (🕓): backendda hali yo'q — qiymat o'ylab topilmaydi */}
        <Row label={t("settings.nightMode")}>
          <PlannedBadge label={t("dash.soon")} />
          <span
            role="switch"
            aria-checked="false"
            aria-disabled="true"
            aria-label={t("settings.nightMode")}
            className="flex h-8 w-14 flex-none items-center rounded-full bg-soft p-1"
          >
            <span className="size-6 rounded-full bg-white shadow-card" />
          </span>
        </Row>

        <ExamDateRow me={me} />
        <ReminderRow me={me} />

      </ul>

      {!miniApp && (
        <button
          type="button"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="mt-2 flex w-fit items-center gap-2 rounded-lg py-2 text-left text-[15px] font-extrabold text-bad-text hover:underline disabled:opacity-60"
        >
          <LogoutIcon size={16} />
          {t("settings.logout")}
        </button>
      )}
    </Card>
  );
};

const EditForm = ({ me, onDone }: { me: User; onDone: () => void }) => {
  const { t } = useTranslation();
  const { values, errors, setField, handleSubmit } = useAppForm(profileSchema, {
    firstName: me.firstName ?? "",
    lastName: me.lastName ?? "",
  });
  const update = useUpdateMeMutation();

  return (
    <form
      onSubmit={handleSubmit((data) => update.mutate(data, { onSuccess: onDone }))}
      className="grid gap-3 sm:grid-cols-2"
      noValidate
    >
      <FormField label={t("auth.firstName")} htmlFor="profile-first" error={errors.firstName}>
        <TextInput
          id="profile-first"
          autoComplete="given-name"
          autoFocus
          value={values.firstName}
          onChange={(e) => setField("firstName", e.target.value)}
          invalid={!!errors.firstName}
        />
      </FormField>
      <FormField label={t("auth.lastName")} htmlFor="profile-last" error={errors.lastName}>
        <TextInput
          id="profile-last"
          autoComplete="family-name"
          value={values.lastName}
          onChange={(e) => setField("lastName", e.target.value)}
          invalid={!!errors.lastName}
        />
      </FormField>
      <div className="flex gap-2 sm:col-span-2">
        <button
          type="button"
          onClick={onDone}
          disabled={update.isPending}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line text-sm font-bold text-slate hover:border-navy"
        >
          <XIcon size={16} />
          {t("common.cancel")}
        </button>
        <button
          type="submit"
          disabled={update.isPending}
          className="btn-hover flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-navy text-sm font-extrabold text-white disabled:opacity-60"
        >
          <CheckIcon size={16} />
          {update.isPending ? t("profile.saving") : t("profile.save")}
        </button>
      </div>
    </form>
  );
};
