"use client";

import { useTranslation } from "react-i18next";
import { ChevronRightIcon } from "@/components/ui/icons";
import { Link } from "@/components/ui/link";

export type Crumb = { label: React.ReactNode; href?: string };

// Ichki sahifalar tepasidagi yo'l: "Yo'l belgilari › Ogohlantiruvchi belgilar › 1.22". Oxirgisi — joriy sahifa
export const Breadcrumbs = ({ items }: { items: Crumb[] }) => {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("signsPage.breadcrumbs")}>
      <ol className="m-0 flex list-none flex-wrap items-center gap-x-1.5 gap-y-1 p-0 text-[13px] font-semibold text-muted sm:text-sm">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex min-w-0 items-center gap-1.5">
              {item.href && !last ? (
                <Link href={item.href} className="truncate text-muted no-underline hover:text-ink hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="truncate font-bold text-ink">
                  {item.label}
                </span>
              )}
              {!last && <ChevronRightIcon size={14} className="flex-none" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
