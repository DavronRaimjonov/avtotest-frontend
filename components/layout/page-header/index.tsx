import { cn } from "@/lib/helpers";
import { LangSwitcher } from "../lang-switcher";
import { PlanBadge } from "../plan-badge";
import { UserAvatar } from "../user-avatar";

// Sahifa sarlavhasi (dizayndagi "Testlar / Qaysi usulda tayyorlanishni tanlang" + o'ngda til, tarif belgisi va avatar).
// Mobilda til, tarif va avatar ko'rinmaydi (til — "Yana" sahifasida). children — sarlavha ostidagi tablar va h.k.
export const PageHeader = ({
  title,
  subtitle,
  children,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) => (
  <header className={cn("flex flex-col gap-4 lg:gap-5", className)}>
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="m-0 text-xl leading-tight font-extrabold tracking-tight wrap-break-word text-ink lg:text-2xl">{title}</h1>
        {subtitle && <p className="m-0 text-sm leading-relaxed text-muted">{subtitle}</p>}
      </div>
      <TopActions className="max-lg:hidden" />
    </div>
    {children}
  </header>
);

export const TopActions = ({ className }: { className?: string }) => (
  <div className={cn("flex flex-none items-center gap-2.5", className)}>
    <LangSwitcher tone="light" />
    <PlanBadge />
    <UserAvatar />
  </div>
);

// Sahifa konteyneri: sidebar yonida kenglik va chekinishlar bir xil bo'lsin
export const PageContainer = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("mx-auto flex w-full max-w-330 min-w-0 flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:gap-6 lg:px-8 lg:pt-8", className)}>
    {children}
  </div>
);
