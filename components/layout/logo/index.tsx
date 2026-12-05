import { Link } from "@/components/ui/link";
import { cn } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";

// Brend: UzPrava. Fayllar — public/brand (uzprava-logo.svg, uzprava-logo-dark.svg, uzprava-icon.svg).
// Saytda belgi inline SVG, nomi HTML matn: <img> ichidagi SVG sayt shriftini (Manrope) yuklay olmaydi
export const BRAND_NAME = "UzPrava";

// Belgi — sariq guvohnoma + yashil "✓". tone: dark — to'q fonda (header, footer), light — oq fonda
export const BrandMark = ({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) => {
  const dark = tone === "dark";
  return (
    <svg viewBox="0 0 80 62" className={className} aria-hidden="true">
      <rect x="2" y="6" width="66" height="46" rx="8" fill="#FFC21A" />
      <rect x="2" y="6" width="66" height="9" rx="4" fill={dark ? "#FFFFFF" : "#0E1A3A"} opacity={dark ? 0.35 : 1} />
      <rect x="10" y="22" width="16" height="20" rx="3" fill="#0E1A3A" />
      <rect x="32" y="24" width="28" height="4" rx="2" fill="#0E1A3A" />
      <rect x="32" y="32" width="20" height="4" rx="2" fill="#0E1A3A" opacity=".5" />
      <circle cx="64" cy="46" r="13" fill="#22A55A" stroke={dark ? "#0E1A3A" : "#FFFFFF"} strokeWidth="3" />
      <path
        d="M58 46l4 4 8-8"
        fill="none"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

// "Uz" + sariq "Prava" (to'q fonda accent, oq fonda to'qroq sariq — uzprava-logo.svg kabi)
export const BrandName = ({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) => (
  <span className={cn("font-extrabold tracking-tight", tone === "dark" ? "text-white" : "text-navy", className)}>
    Uz<span className={tone === "dark" ? "text-accent" : "text-[#E0A200]"}>Prava</span>
  </span>
);

export const Logo = () => (
  <Link href={ROUTES.home} aria-label={BRAND_NAME} className="flex items-center gap-2 no-underline">
    <BrandMark className="h-8 w-auto" />
    <BrandName className="text-xl" />
  </Link>
);
