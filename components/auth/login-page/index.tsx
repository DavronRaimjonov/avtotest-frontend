"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BrandMark, BrandName, BRAND_NAME } from "@/components/layout/logo";
import { ChevronLeftIcon, WarningIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { useMetaQuery } from "@/hooks/useQuery";
import { currentLang } from "@/i18n";
import { localePath, ROUTES, safeInternalPath } from "@/lib/routes";
import { hasAuthTokens } from "@/request/token";
import { type AuthView, useAuthStore } from "@/store/auth.store";
import { ChangePasswordForm } from "../change-password-form";
import { ForgotForm } from "../forgot-form";
import { LoginForm } from "../login-form";
import { ResetForm } from "../reset-form";
import { SetPasswordForm } from "../set-password-form";
import { TelegramPhoneView } from "../telegram-phone-view";
import { TelegramView } from "../telegram-view";

const FORMS: Record<AuthView, () => React.ReactNode> = {
  login: LoginForm,
  forgot: ForgotForm,
  reset: ResetForm,
  change: ChangePasswordForm,
  telegram: () => <TelegramView purpose="login" />,
  telegramLink: () => <TelegramView purpose="link" />,
  setPassword: SetPasswordForm,
  telegramPhone: TelegramPhoneView,
};

// Karta ichidagi "orqaga" qaysi bosqichga qaytaradi (qolganlarida — sahifadan chiqish)
const BACK: Partial<Record<AuthView, AuthView>> = { forgot: "login", reset: "forgot", telegram: "login" };

// Sarlavha va izoh (dizayndagi matnlar). setPassword — o'z sarlavhasini o'zi chizadi
const SUBTITLE: Partial<Record<AuthView, string>> = {
  login: "loginUi.loginSubtitle",
  telegram: "loginUi.telegramSubtitle",
  forgot: "auth.forgotText",
  reset: "loginUi.resetSubtitle",
  telegramPhone: "auth.miniApp.phoneText",
};

const RESET_STATE = {
  loginOpen: false,
  afterLogin: null,
  view: "login",
  telegramPending: null,
  phoneToken: null,
  returnTo: null,
} as const;

// /login — kirish (telefon + parol yoki Telegram), parolni tiklash, parol yaratish/almashtirish, Telegram ulash.
// Kompyuterda chapda to'q ko'k brend paneli, o'ngda forma; mobilda faqat forma.
// Boshqa sahifadan openLogin(...) bilan kelinadi (components/auth/login-sync), to'g'ridan-to'g'ri ham ochiladi (?next=)
export const LoginPage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const view = useAuthStore((s) => s.view);
  const setView = useAuthStore((s) => s.setView);
  const closeLogin = useAuthStore((s) => s.closeLogin);
  const finishLogin = useAuthStore((s) => s.finishLogin);
  const telegramOff = useAuthStore((s) => s.telegramOff);
  const telegramPending = useAuthStore((s) => s.telegramPending);

  useEffect(() => {
    // Sahifa to'g'ridan-to'g'ri ochildi (havola, proxy redirect, yangilash)
    if (!useAuthStore.getState().loginOpen) {
      // Ichki qaytish manzili: faqat shu saytdagi yo'l (lib/routes safeInternalPath)
      const next = safeInternalPath(new URLSearchParams(window.location.search).get("next"));
      if (hasAuthTokens()) {
        // next — til prefiksi bilan (proxy shunday beradi), shuning uchun xom router
        router.replace(next ?? localePath(currentLang(), ROUTES.home));
        return;
      }
      useAuthStore.setState({ ...RESET_STATE, loginOpen: true, returnTo: next });
    }
    // Brauzerning "orqaga" tugmasi bilan chiqildi — holat tozalanadi (qayta yo'naltirilmaydi)
    return () => {
      if (useAuthStore.getState().loginOpen) useAuthStore.setState(RESET_STATE);
    };
    // Faqat ochilganda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Zaxira set-password'da foydalanuvchi allaqachon kirgan: chiqsa ham kirishdan oldingi amal bajariladi.
  // Ro'yxatdan o'tishdagi "Parol yarating" (telegramPending) tashlab ketilsa — kirmagan bo'lib qoladi
  const leave = view === "setPassword" && !telegramPending ? finishLogin : closeLogin;

  const Form = FORMS[view];
  const back = BACK[view];
  const subtitle = SUBTITLE[view];
  const ownHeader = view === "setPassword";

  return (
    <div className="flex min-h-dvh bg-bg">
      <BrandPanel />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between px-4 sm:px-6 lg:h-20 lg:justify-end lg:px-10">
          <Link href={ROUTES.home} aria-label={BRAND_NAME} className="flex items-center gap-2 no-underline lg:hidden">
            <BrandMark tone="light" className="h-8 w-auto" />
            <BrandName tone="light" className="text-xl" />
          </Link>
          <button
            type="button"
            onClick={leave}
            className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-bold text-navy hover:bg-white"
          >
            <ChevronLeftIcon size={18} />
            {t("common.back")}
          </button>
        </header>

        <main className="flex flex-1 items-start justify-center px-4 pt-4 pb-12 sm:px-6 sm:pt-10 lg:items-center lg:pt-0">
          <section aria-labelledby="auth-title" className="flex w-full max-w-120 animate-up flex-col gap-6 text-ink">
            {!ownHeader && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  {back && (
                    <button
                      type="button"
                      onClick={() => setView(back)}
                      aria-label={t("common.back")}
                      className="-ml-2 flex size-10 items-center justify-center rounded-xl text-navy hover:bg-white"
                    >
                      <ChevronLeftIcon size={20} />
                    </button>
                  )}
                  <h1 id="auth-title" className="m-0 text-[26px] leading-tight font-extrabold tracking-tight lg:text-[32px]">
                    {t(`loginUi.titles.${view}`)}
                  </h1>
                </div>
                {subtitle && <p className="m-0 text-base leading-relaxed text-muted lg:text-lg">{t(subtitle)}</p>}
              </div>
            )}

            {/* Bot sozlanmagan bo'lsa — ogohlantirish (telefon + parol baribir ishlaydi) */}
            {view === "login" && telegramOff && (
              <p className="m-0 flex items-start gap-2 rounded-2xl bg-warn-bg px-4 py-3 text-sm font-semibold text-warn-text">
                <WarningIcon size={18} className="mt-px flex-none" />
                {t("auth.telegram.off")}
              </p>
            )}

            <Form key={view} />
          </section>
        </main>
      </div>
    </div>
  );
};

// Chap panel (faqat kompyuterda): logo, shior, qisqa ma'lumot va belgilar
const BrandPanel = () => {
  const { t } = useTranslation();
  const { data: meta } = useMetaQuery();
  const sizes = meta?.testSizes?.length ? meta.testSizes.map((s) => s.count).join(" · ") : "20 · 50 · 100 · 200";

  return (
    <aside className="flex w-7/12 flex-none flex-col justify-between bg-navy px-16 py-14 text-white max-lg:hidden xl:px-20">
      <Link href={ROUTES.home} aria-label={BRAND_NAME} className="flex w-fit items-center gap-3 no-underline">
        <BrandMark tone="dark" className="h-11 w-auto" />
        <BrandName tone="dark" className="text-[26px]" />
      </Link>

      <div className="flex max-w-170 flex-col gap-6">
        <h2 className="m-0 text-[40px] leading-[1.08] font-extrabold tracking-tight xl:text-[44px]">
          {t("loginUi.heroStart")} <span className="text-accent">{t("loginUi.heroAccent")}</span> {t("loginUi.heroEnd")}
        </h2>
        <p className="m-0 text-xl leading-relaxed text-pale">
          {meta ? t("loginUi.heroText", { count: meta.questionCount }) : t("loginUi.heroTextNoCount")}
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
          {[t("loginUi.pillLangs"), t("loginUi.pillSizes", { sizes }), t("loginUi.pillMiniApp")].map((pill) => (
            <li key={pill} className="rounded-full bg-white/10 px-5 py-2.5 text-base font-bold">
              {pill}
            </li>
          ))}
        </ul>
      </div>

      <span aria-hidden="true" />
    </aside>
  );
};
