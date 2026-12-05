"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import type { MySchool } from "@/@types";
import { Card, Modal, Skeleton } from "@/components/dashboard/ui";
import { ArrowRightIcon, BuildingIcon, CheckIcon, PencilIcon, RetryIcon, WarningIcon, XIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { cn, formatDate, getErrorCode, getErrorMessage } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useEndedSchool, useJoinSchoolMutation, useSchoolQuery } from "./use-school";

// "Avto Lider · Guruh A · 15.02.2027 gacha"
export const schoolLine = (s: MySchool, until: string) => `${s.school.name} · ${s.group.name} · ${until}`;

const SchoolTile = ({ className }: { className?: string }) => (
  <span className={cn("flex size-14 flex-none items-center justify-center rounded-2xl bg-tint-blue text-navy-2", className)}>
    <BuildingIcon size={20} />
  </span>
);

// Profil → "O'quv markaz" (id="school", "Yana" menyusidagi havola shu yerga). Mini App ichida ko'rinmaydi.
// Markazda bo'lmasa — "Kodni kiritish" oynasi, bo'lsa — markaz, guruh va muddat
export const SchoolSection = () => {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch, enabled } = useSchoolQuery();
  const [open, setOpen] = useState(false);
  // Markaz panelidagi QR: /profile?schoolCode=AVT-7K3F — kod oynasi to'ldirilgan holda ochiladi
  const qrParam = useSyncExternalStore(noopSubscribe, readSchoolCodeParam, () => null);
  const [qrCode, setQrCode] = useState("");
  const [qrHandled, setQrHandled] = useState(false);
  const qrReady = enabled && !isPending && qrParam != null;

  // Bir marta (ma'lumot kelgach). Allaqachon markazda bo'lsa — oyna ochilmaydi, bo'lim ko'rsatiladi
  if (qrReady && !qrHandled) {
    setQrHandled(true);
    const code = cleanJoinCode(qrParam);
    if (code.length >= 3 && !data && !isError) {
      setQrCode(code);
      setOpen(true);
    }
  }

  // /profile#school — ma'lumot kelgach bo'limga o'tiladi
  useEffect(() => {
    if (isPending || typeof window === "undefined" || window.location.hash !== "#school") return;
    document.getElementById("school")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [isPending]);

  // Parametr bir marta ishlatiladi: yangilanganda yoki orqaga qaytilganda oyna qayta ochilmasin
  useEffect(() => {
    if (!qrReady) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(SCHOOL_CODE_PARAM);
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    document.getElementById("school")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [qrReady]);

  if (!enabled) return null;
  if (isPending) return <Skeleton className="h-28" />;

  return (
    <Card id="school" className="flex min-w-0 scroll-mt-6 flex-wrap items-center gap-3.5 p-4 sm:p-6">
      <SchoolTile className="size-11" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="m-0 text-base font-extrabold sm:text-lg">{t("school.title")}</h2>
        {isError ? (
          <span className="text-[13px] text-muted">{t("school.loadError")}</span>
        ) : data ? (
          <>
            <b className="text-sm leading-snug wrap-break-word text-ink">
              {schoolLine(data, t("school.until", { date: formatDate(data.endsAt) }))}
            </b>
            <span className="text-[13px] text-muted">{t("school.perks")}</span>
          </>
        ) : (
          <span className="text-[13px] text-muted">{t("school.enterHint")}</span>
        )}
      </div>
      {isError ? (
        <button
          type="button"
          onClick={() => refetch()}
          className="flex h-10 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm font-bold text-ink hover:border-navy"
        >
          <RetryIcon size={16} />
          {t("common.retry")}
        </button>
      ) : (
        !data && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="btn-hover flex h-10 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-extrabold text-white max-sm:w-full"
          >
            <PencilIcon size={16} />
            {t("school.enterCode")}
          </button>
        )
      )}
      {open && (
        <SchoolJoinModal
          initialCode={qrCode}
          onClose={() => {
            setOpen(false);
            setQrCode("");
          }}
        />
      )}
    </Card>
  );
};

// Xato kodlari bo'yicha matn (school.errors.*), boshqalari — umumiy xatolar
const SCHOOL_ERRORS = new Set([
  "INVALID_JOIN_CODE",
  "SCHOOL_DISABLED",
  "GROUP_CLOSED",
  "NO_FREE_SEATS",
  "STUDENT_IN_OTHER_SCHOOL",
  "STUDENT_ALREADY_IN_SCHOOL",
]);

const JOIN_CODE_MAX = 12;
export const SCHOOL_CODE_PARAM = "schoolCode";

// Kiritilgan yoki QR'dan kelgan kod: katta harf, faqat A-Z 0-9 va "-"
const cleanJoinCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, JOIN_CODE_MAX);

const noopSubscribe = () => () => {};
const readSchoolCodeParam = () => new URLSearchParams(window.location.search).get(SCHOOL_CODE_PARAM);

// O'quv markaz kodi: yangi format AVT- + 7 belgi (AVT-7K3FQ9M, 11 belgi), eski AVT-7K3F ham ishlaydi — 12 belgigacha.
// 5 marta noto'g'ri kod → 429 TOO_MANY_ATTEMPTS (kutish vaqti bilan, getErrorMessage).
// "O'quv markaz kodi": ogohlantirish (natijalar o'qituvchiga ko'rinadi) va markaz orqali ochiladiganlar
// initialCode — QR orqali kelgan kod (o'quvchi rozilik matnini o'qib, o'zi "Qo'shilish"ni bosadi)
export const SchoolJoinModal = ({ onClose, initialCode = "" }: { onClose: () => void; initialCode?: string }) => {
  const { t } = useTranslation();
  const [code, setCode] = useState(initialCode);
  const join = useJoinSchoolMutation();
  const errorCode = join.isError ? getErrorCode(join.error) : undefined;
  const error = join.isError
    ? errorCode && SCHOOL_ERRORS.has(errorCode)
      ? t(`school.errors.${errorCode}`)
      : getErrorMessage(join.error)
    : null;

  if (join.isSuccess) {
    return (
      <Modal titleId="school-title" title={t("school.joinedTitle")} onClose={onClose}>
        <p className="m-0 text-sm leading-relaxed text-slate">
          {schoolLine(join.data, t("school.until", { date: formatDate(join.data.endsAt) }))}
        </p>
        <p className="m-0 rounded-2xl bg-ok-bg px-4 py-3 text-sm leading-relaxed text-ok-text">{t("school.perks")}</p>
        <button
          type="button"
          onClick={onClose}
          className="btn-hover flex h-12 items-center justify-center gap-2 rounded-2xl bg-navy text-sm font-extrabold text-white"
        >
          <CheckIcon size={16} />
          {t("school.done")}
        </button>
      </Modal>
    );
  }

  return (
    <Modal titleId="school-title" title={t("school.codeTitle")} onClose={onClose} locked={join.isPending}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim().length >= 3) join.mutate(code);
        }}
      >
        <label htmlFor="school-code" className="-mt-2 text-sm text-muted">
          {t("school.codeHint")}
        </label>
        <input
          id="school-code"
          value={code}
          onChange={(e) => {
            setCode(cleanJoinCode(e.target.value));
            if (join.isError) join.reset();
          }}
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={JOIN_CODE_MAX}
          placeholder="AVT-7K3FQ9M"
          aria-invalid={!!error}
          aria-describedby={error ? "school-error" : undefined}
          className={cn(
            "h-14 w-full rounded-2xl border-2 bg-white px-3 text-center text-xl font-extrabold tracking-[0.14em] sm:text-2xl text-ink outline-none placeholder:text-pale focus:border-navy",
            error ? "border-bad" : "border-line",
          )}
        />
        <p className="m-0 flex items-start gap-2 rounded-2xl bg-tint-yellow px-4 py-3 text-sm font-semibold text-tint-yellow-fg">
          <WarningIcon size={16} className="mt-0.5 flex-none" />
          {t("school.consent")}
        </p>
        <p className="m-0 rounded-2xl bg-ok-bg px-4 py-3 text-sm leading-relaxed text-ok-text">
          <b>{t("school.freeTitle")}</b> {t("school.freeText")}
        </p>
        {error && (
          <p id="school-error" role="alert" className="m-0 text-sm font-semibold text-bad-text">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={join.isPending || code.trim().length < 3}
          className="btn-hover flex h-12 items-center justify-center gap-2 rounded-2xl bg-navy text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CheckIcon size={16} />
          {join.isPending ? t("school.joining") : t("school.join")}
        </button>
      </form>
    </Modal>
  );
};

// Bosh panel: markaz kartasi (faqat markaz o'quvchisida) yoki "Markaz orqali kirish tugadi" banneri
export const SchoolDashboardCard = () => {
  const { t } = useTranslation();
  const { data } = useSchoolQuery();
  if (!data) return <SchoolEndedBanner />;

  return (
    <Card className="flex min-w-0 flex-wrap items-center gap-3.5 border-2 border-tint-blue p-4 sm:gap-4 sm:p-5">
      <SchoolTile className="size-11 sm:size-13" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-xs font-extrabold tracking-wide text-muted uppercase">{t("school.title")}</span>
        <b className="text-base leading-snug font-extrabold wrap-break-word sm:text-lg">
          {schoolLine(data, t("school.until", { date: formatDate(data.endsAt) }))}
        </b>
        <span className="text-[13px] text-muted">{t("school.perks")}</span>
      </div>
      <span className="rounded-full bg-tint-blue px-2.5 py-1 text-xs font-extrabold text-navy-2">{t("school.badge")}</span>
    </Card>
  );
};

const SchoolEndedBanner = () => {
  const { t } = useTranslation();
  const { ended, dismiss } = useEndedSchool();
  if (!ended) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3.5 rounded-3xl border border-bad-line bg-bad-bg p-4 sm:px-5">
      <span aria-hidden="true" className="text-xl">⏳</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-base font-extrabold text-bad-text">{t("school.ended")}</b>
        <span className="text-[13px] text-bad-text">{t("school.endedText", { name: ended })}</span>
      </div>
      <div className="flex gap-2 max-sm:w-full">
        <Link
          href={ROUTES.pricing}
          className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-extrabold text-white no-underline max-sm:flex-1"
        >
          <ArrowRightIcon size={16} />
          {t("paywall.cta")}
        </Link>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("common.close")}
          title={t("common.close")}
          className="flex size-11 flex-none items-center justify-center rounded-xl text-bad-text hover:bg-white/60"
        >
          <XIcon size={16} />
        </button>
      </div>
    </div>
  );
};
