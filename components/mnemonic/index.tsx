"use client";

import { useTranslation } from "react-i18next";
import type { MnemonicFields, Topic } from "@/@types";
import { ArrowRightIcon, BulbIcon, CrownIcon, LockIcon, LoginIcon } from "@/components/ui/icons";
import { useTopicMnemonicsQuery } from "@/hooks/useQuery";
import { cn } from "@/lib/helpers";
import { useAuthStore } from "@/store/auth.store";
import { usePaywallStore } from "@/store/paywall.store";

// Izoh tagidagi "Eslab qolish uchun" (API-app.md 2.6.3). mnemonic bor — sariq blok; mnemonicLocked — xira
// "skelet" + "Max bilan ochish" (paywall mnemonics); ikkalasi ham yo'q — hech narsa chiqmaydi.
// variant="row" — izoh bilan bitta ramka ichidagi qator (natija tahlili, dizayn 08): o'z ramkasi yo'q
export const MnemonicBlock = ({
  mnemonic,
  mnemonicLocked,
  className,
  variant = "card",
}: MnemonicFields & { className?: string; variant?: "card" | "row" }) => {
  const { t } = useTranslation();
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  if (!mnemonic && !mnemonicLocked) return null;

  if (mnemonic) {
    return (
      <div className={cn("flex min-w-0 gap-3 rounded-2xl bg-tint-yellow px-4 py-3 lg:px-5 lg:py-4", className)}>
        <BulbIcon size={18} className="mt-0.5 flex-none text-tint-yellow-fg" />
        <p className="m-0 min-w-0 text-sm leading-relaxed font-semibold break-words text-tint-yellow-fg">
          <span className="sr-only">{t("mnemonic.title")}: </span>
          {mnemonic}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-3 p-4 sm:gap-x-4 lg:px-5",
        variant === "card" ? "rounded-2xl border border-line bg-white" : "bg-bg/60",
        className,
      )}
    >
      <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-tint-yellow text-tint-yellow-fg lg:size-10">
        <BulbIcon size={18} />
      </span>
      <div className="flex min-w-0 flex-[1_1_160px] flex-col gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <b className="text-sm text-ink lg:text-base">{t("mnemonic.title")}</b>
          <MaxBadge />
        </span>
        {/* Haqiqiy matn kelmaydi — xira "skelet" chiziqlar */}
        <span className="flex w-full flex-col gap-2" aria-hidden="true">
          <span className="h-2.5 w-11/12 rounded-full bg-soft" />
          <span className="h-2.5 w-2/3 rounded-full bg-soft" />
        </span>
      </div>
      <button
        type="button"
        onClick={() => openPaywall("mnemonics")}
        className="flex h-10 flex-none items-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:bg-navy-2 max-sm:w-full max-sm:justify-center"
      >
        <ArrowRightIcon size={16} />
        {t("mnemonic.unlock")}
      </button>
    </div>
  );
};

const MaxBadge = () => (
  <span className="flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-xs font-extrabold text-accent">
    <LockIcon size={12} strokeWidth={2.6} />
    Max
  </span>
);

// Mavzu sahifasidagi kartochkalar: GET /me/topics/:id/mnemonics. Max yo'q (locked) — count ta xira kartochka va
// paywall. Mehmonga so'rov yuborilmaydi — Topic.mnemonicCount bilan qulf karta, tugma kirish sahifasini ochadi
export const TopicMnemonics = ({ topic }: { topic: Topic }) => {
  const { t } = useTranslation();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openLogin = useAuthStore((s) => s.openLogin);
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  const hasAny = (topic.mnemonicCount ?? 0) > 0;
  const { data, isPending } = useTopicMnemonicsQuery(topic.id, hasAny);

  if (!hasAny || (hasSession && isPending)) return null;
  const count = data?.count ?? topic.mnemonicCount ?? 0;
  const items = data && !data.locked ? data.items : [];
  if (!count) return null;

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-3xl border border-line bg-white p-4 lg:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-tint-yellow text-tint-yellow-fg">
          <BulbIcon size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <b className="text-base leading-tight lg:text-lg">{t("mnemonic.title")}</b>
          <span className="text-xs text-muted lg:text-[13px]">{t("mnemonic.topicCount", { n: count })}</span>
        </div>
        {!items.length && <MaxBadge />}
      </div>

      {items.length > 0 ? (
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {items.map((text, i) => (
            <li key={i} className="flex min-w-0 gap-3 rounded-2xl bg-tint-yellow px-4 py-3 text-sm leading-relaxed break-words text-slate">
              <b className="text-tint-yellow-fg">{i + 1}</b>
              {text}
            </li>
          ))}
        </ol>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <ul className="m-0 flex w-full list-none flex-col gap-2 p-0" aria-hidden="true">
            {Array.from({ length: Math.min(count, 4) }, (_, i) => (
              <li key={i} className="flex flex-col gap-1.5 rounded-2xl bg-bg px-4 py-3.5 blur-[1.5px]">
                <span className="h-2.5 w-11/12 rounded-full bg-soft" />
                <span className="h-2.5 w-2/3 rounded-full bg-soft" />
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => (hasSession ? openPaywall("mnemonics") : openLogin())}
            className="btn-hover flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-extrabold text-white"
          >
            {hasSession ? <CrownIcon size={16} /> : <LoginIcon size={16} />}
            {hasSession ? t("mnemonic.unlock") : t("common.login")}
          </button>
        </div>
      )}
    </section>
  );
};
