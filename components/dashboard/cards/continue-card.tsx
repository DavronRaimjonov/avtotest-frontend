"use client";

import { useTranslation } from "react-i18next";
import { GridIcon, PlayIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";
import { attemptHref, ROUTES } from "@/lib/routes";
import { Card, Skeleton } from "../ui";
import { useContinueAttempt } from "../use-dashboard";
import { attemptLabel, whenLabel } from "../utils";

// "Davom ettiring: Variant 12 — 8/20" (tugallanmagan test) yoki "Yangi test". Telefonda izoh qatori yo'q (M1)
export const ContinueCard = () => {
  const { t } = useTranslation();
  const { attempt, isPending } = useContinueAttempt();
  if (isPending) return <Skeleton className="h-36 lg:h-full lg:min-h-60" />;

  // answeredCount / lastActivityAt — GET /attempts ro'yxatida
  const answered = attempt?.answeredCount ?? null;
  const title = attempt
    ? `${attemptLabel(t, attempt)}${answered !== null ? ` — ${answered}/${attempt.questionCount}` : ""}`
    : t("dash.newTest");
  const href = attempt ? attemptHref(attempt) : ROUTES.tests;

  return (
    <Card className="flex flex-col gap-5 lg:p-7">
      <div className="flex items-center gap-4">
        <span className="flex size-14 flex-none items-center justify-center rounded-2xl bg-tint-yellow text-tint-yellow-fg">
          <GridIcon size={26} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <span className="rounded-full bg-tint-yellow px-3 py-1 text-sm font-bold text-tint-yellow-fg uppercase">
            {attempt ? t("dash.continueBadge") : t("dash.newBadge")}
          </span>
          <b className="text-lg leading-snug font-bold">{title}</b>
          <span className="text-sm text-muted max-lg:hidden">
            {attempt
              ? `${t(`mode.${attempt.mode}.title`)} · ${whenLabel(t, attempt.lastActivityAt ?? attempt.startedAt)}`
              : t("dash.newTestText")}
          </span>
        </div>
        <Link
          href={href}
          aria-label={attempt ? t("dash.continue") : t("dash.newTest")}
          className="btn-hover flex size-16 flex-none items-center justify-center rounded-2xl bg-navy text-white no-underline"
        >
          <PlayIcon size={22} />
        </Link>
      </div>
      {attempt && answered !== null && (
        <span
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={attempt.questionCount}
          aria-valuenow={answered}
          className="block h-2.5 w-full overflow-hidden rounded-full bg-soft"
        >
          <span
            className="block h-full rounded-full bg-accent"
            style={{ width: `${Math.min(100, (answered / Math.max(1, attempt.questionCount)) * 100)}%` }}
          />
        </span>
      )}
    </Card>
  );
};
