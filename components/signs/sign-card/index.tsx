"use client";

import Image from "next/image";
import type { Sign } from "@/@types";
import { Link } from "@/components/ui/link";
import { Skeleton } from "@/components/ui/states";
import { ROUTES } from "@/lib/routes";

// Belgi kartochkasi: kulrang maydonda SVG rasm, raqam (pill) va nom. group — manzil uchun kategoriya slug'i
export const SignCard = ({ sign, group }: { sign: Sign; group: string }) => (
  <Link
    href={ROUTES.sign(group, sign.slug)}
    className="lift flex min-w-0 flex-col gap-3 rounded-3xl border border-line bg-white p-3 text-ink no-underline sm:p-4"
  >
    <span className="relative flex h-24 items-center justify-center rounded-2xl bg-bg lg:h-28">
      <span className="relative size-16 lg:size-20">
        <Image src={sign.imageUrl} alt={sign.name} fill unoptimized sizes="80px" className="object-contain" />
      </span>
    </span>
    <span className="flex flex-col items-start gap-2 px-1 pb-1">
      <span className="rounded-full bg-navy px-2.5 py-0.5 text-xs font-extrabold text-white tabular-nums">{sign.code}</span>
      <b className="line-clamp-3 text-[13px] leading-snug wrap-break-word sm:text-sm">{sign.name}</b>
    </span>
  </Link>
);

export const SignCardSkeleton = () => <Skeleton className="h-44 rounded-3xl lg:h-52" />;

export const SIGN_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";
