"use client";

import { useTranslation } from "react-i18next";
import {
  BookIcon,
  BookmarkIcon,
  ChartIcon,
  GridIcon,
  RepeatIcon,
  RetryIcon,
  SignIcon,
  WarningIcon,
} from "@/components/ui/icons";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useAccess } from "@/hooks/useAccess";
import {
  useHardQuestionsQuery,
  useMarathonQuery,
  useMetaQuery,
  useReviewQuery,
  useStatsQuery,
  useVariantsQuery,
} from "@/hooks/useQuery";
import { useRouter } from "@/hooks/useRouter";
import { percent } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/auth.store";
import { requireLogin, type LoginReason } from "@/store/login-required.store";
import { usePaywallStore } from "@/store/paywall.store";
import { ExamHero } from "./exam-hero";
import { HubCard, type HubAction, type HubCardProps } from "./hub-card";
import { formatCount, Pill, PlanTag } from "./parts";
import { RandomPanel } from "./random-panel";

// Testlar markazi (/tests, dizayn 37 — eng yangisi, 02, M8, M9): real imtihon banneri, bo'limlar kartalari (3×2),
// pastda tasodifiy test paneli. Mobilda (M8): banner, "Tasodifiy test", "Bo'limlar" ro'yxati
export const TestsHub = () => {
  const { t } = useTranslation();
  return (
    <PageContainer>
      <PageHeader title={t("testsHub.title")} subtitle={<span className="max-lg:hidden">{t("testsHub.subtitle")}</span>} />
      <ExamHero />
      <section aria-labelledby="hub-sections-title" className="flex flex-col gap-3 max-lg:order-2">
        <h2
          id="hub-sections-title"
          className="m-0 text-xs font-extrabold tracking-wider text-muted uppercase lg:sr-only"
        >
          {t("testsHub.sections")}
        </h2>
        <HubCards />
      </section>
      <RandomPanel className="max-lg:order-1" />
      <p className="m-0 text-[13px] text-muted max-lg:hidden">{t("testsHub.random.note")}</p>
    </PageContainer>
  );
};

const HubCards = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const hasSession = useAuthStore((s) => s.hasSession);
  const openPaywall = usePaywallStore((s) => s.openPaywall);
  const { has, isLoading: accessLoading } = useAccess();
  const { data: meta } = useMetaQuery();
  // Mehmonda so'rov ketmaydi
  const { data: stats } = useStatsQuery();
  const { data: hard } = useHardQuestionsQuery();
  const { data: marathon } = useMarathonQuery();
  const { data: review } = useReviewQuery();
  // Variantlar sahifasi bilan bir xil kesh (20 savollik): "Tugallanmagan: 2", "18 / 67 yechildi"
  const { data: variants } = useVariantsQuery(20);
  const hardProgress = hard && hard.total > 0 ? hard : undefined;
  const variantsInProgress = hasSession ? (variants?.inProgress ?? 0) : 0;

  const reviewLocked = !accessLoading && !has("smart_review");

  // Mehmonga yopiq bo'lim: "Kirish kerak" oynasi, kirgach o'sha sahifaga
  const guestGate = (href: string, reason: LoginReason): HubAction =>
    hasSession ? { type: "link", href } : { type: "button", onClick: () => requireLogin(reason, () => router.push(href)) };

  // Tarif bilan ochiladigan bo'lim: mehmonga kirish, tarifsizga paywall
  const paidGate = (href: string, locked: boolean, reason: LoginReason, feature: "smart_review"): HubAction =>
    !hasSession
      ? { type: "button", onClick: () => requireLogin(reason, () => router.push(href)) }
      : locked
        ? { type: "button", onClick: () => openPaywall(feature) }
        : { type: "link", href };

  const n20 = meta?.variantsBySize?.["20"];
  const n10 = meta?.variantsBySize?.["10"];

  const hardLabel = hardProgress ? t("hard.progress", { mastered: hardProgress.mastered, total: hardProgress.total }) : "";
  const marathonPosition = marathon
    ? { position: formatCount(marathon.position), total: formatCount(marathon.total) }
    : undefined;
  const marathonLabel = marathon
    ? t("testsHub.cards.marathon.progress", { ...marathonPosition, percent: marathon.percent })
    : "";
  const variantsSolved =
    hasSession && variants && variants.total > 0
      ? t("testsHub.cards.variants.solved", { solved: variants.solved, total: variants.total })
      : undefined;
  const newTag = <Pill tone="green">{t("testsHub.new")}</Pill>;

  // Tartib: kompyuterda (37) variantlar, mavzular, qiyin, marafon, belgilar, aqlli takrorlash;
  // mobilda (M8 + M9) qo'shimcha xatolarim va saqlanganlar
  const cards: (HubCardProps & { key: string })[] = [
    {
      key: "variants",
      title: t("testsHub.cards.variants.title"),
      desc:
        n20 != null && n10 != null
          ? t("testsHub.cards.variants.desc", { n20, n10 })
          : t("testsHub.cards.variants.descShort"),
      // M8: "18 / 67 yechildi" va progress — faqat mobil qatorda
      mobileDesc: variantsSolved,
      mobileProgress:
        variants && variantsSolved
          ? { value: percent(variants.solved, variants.total), tone: "bg-navy-2", label: variantsSolved }
          : undefined,
      Icon: GridIcon,
      tone: "bg-tint-blue text-navy-2",
      note:
        variantsInProgress > 0 ? (
          <Pill tone="yellow">{t("testsHub.cards.variants.inProgress", { count: variantsInProgress })}</Pill>
        ) : undefined,
      action: { type: "link", href: ROUTES.variants },
    },
    {
      key: "topics",
      title: t("testsHub.cards.topics.title"),
      desc: meta
        ? t("testsHub.cards.topics.desc", { topics: meta.topicCount, questions: formatCount(meta.questionCount) })
        : t("testsHub.cards.topics.descShort"),
      Icon: BookIcon,
      tone: "bg-tint-green text-ok-text",
      locked: !hasSession,
      action: guestGate(ROUTES.topics, "topic"),
    },
    {
      key: "hard",
      title: t("testsHub.cards.hard.title"),
      desc: t("testsHub.cards.hard.desc"),
      mobileDesc: t("testsHub.cards.hard.descMobile"),
      // Kirganda: "24 / 100 o'zlashtirildi" (GET /me/hard-questions); ro'yxat hali bo'sh yoki xato — progress yo'q
      progress: hardProgress
        ? { value: (hardProgress.mastered / hardProgress.total) * 100, label: hardLabel, caption: hardLabel }
        : undefined,
      mobileProgress: hardProgress
        ? { value: (hardProgress.mastered / hardProgress.total) * 100, label: hardLabel }
        : undefined,
      mobileTag: hardProgress ? (
        <Pill tone="green">
          {hardProgress.mastered}/{hardProgress.total}
        </Pill>
      ) : undefined,
      Icon: WarningIcon,
      tone: "bg-tint-red text-bad-text",
      locked: !hasSession,
      actionLabel: t("testsHub.cards.hard.action"),
      action: guestGate(ROUTES.hard, "hard"),
    },
    {
      // Marafon (GET /me/marathon): "420 / 1 353 · 31%", tugallanmagan bo'lak bo'lsa "Davom ettirish"
      key: "marathon",
      title: t("testsHub.cards.marathon.title"),
      desc: t("testsHub.cards.marathon.desc"),
      mobileDesc: marathonPosition
        ? marathon?.inProgress
          ? t("testsHub.cards.marathon.mobileContinue", marathonPosition)
          : t("testsHub.cards.marathon.position", marathonPosition)
        : undefined,
      Icon: ChartIcon,
      tone: "bg-tint-blue text-navy-2",
      tag: newTag,
      progress: marathon
        ? { value: marathon.percent, tone: "bg-navy-2", label: marathonLabel, caption: marathonLabel }
        : undefined,
      mobileTag: marathon ? <Pill tone="blue">{marathon.percent}%</Pill> : undefined,
      locked: !hasSession,
      actionLabel: marathon?.inProgress ? t("testsHub.continue") : undefined,
      action: guestGate(ROUTES.marathon, "source"),
    },
    {
      // Belgilar testi (GET /signs/quiz, 2.7) — mehmonga ham ochiq
      key: "signs",
      title: t("testsHub.cards.signs.title"),
      desc: t("testsHub.cards.signs.desc"),
      mobileDesc: t("testsHub.cards.signs.descMobile"),
      Icon: SignIcon,
      tone: "bg-tint-green text-ok-text",
      tag: newTag,
      note: <Pill tone="green">{t("testsHub.free")}</Pill>,
      mobileTag: <Pill tone="green">{t("testsHub.free")}</Pill>,
      action: { type: "link", href: ROUTES.signsQuiz },
    },
    {
      // Mobil (M8): "30 ta savol"
      key: "mistakes",
      title: t("testsHub.cards.mistakes.title"),
      desc: stats
        ? t("testsHub.cards.mistakes.descMobile", { count: stats.mistakesCount })
        : t("testsHub.cards.mistakes.descShort"),
      Icon: RetryIcon,
      tone: "bg-tint-red text-bad-text",
      locked: !hasSession,
      className: "lg:hidden",
      action: guestGate(ROUTES.mistakes, "mistakes"),
    },
    {
      key: "review",
      title: t("testsHub.cards.review.title"),
      desc:
        review && !reviewLocked
          ? t("testsHub.cards.review.descToday", { count: review.dueNow })
          : t("testsHub.cards.review.desc"),
      mobileDesc: review && !reviewLocked ? t("testsHub.cards.review.descMobile", { count: review.dueNow }) : undefined,
      Icon: RepeatIcon,
      tone: "bg-tint-blue text-navy-2",
      // 37: tavsif ostida "Pro" yorlig'i
      note: <Pill tone="blue">Pro</Pill>,
      mobileTag: reviewLocked ? <PlanTag plan="Pro" tone="blue" /> : undefined,
      locked: reviewLocked,
      action: paidGate(ROUTES.review, reviewLocked, "source", "smart_review"),
    },
    {
      // Mobil (M8): "4 ta"
      key: "saved",
      title: t("testsHub.cards.saved.title"),
      desc: stats
        ? t("testsHub.cards.saved.descMobile", { count: stats.bookmarksCount })
        : t("testsHub.cards.saved.descShort"),
      Icon: BookmarkIcon,
      tone: "bg-tint-yellow text-tint-yellow-fg",
      locked: !hasSession,
      className: "lg:hidden",
      action: guestGate(ROUTES.saved, "saved"),
    },
  ];

  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3 xl:gap-5">
      {cards.map(({ key, ...card }, i) => (
        <HubCard key={key} {...card} style={{ animationDelay: `${i * 0.03}s` }} />
      ))}
    </ul>
  );
};
