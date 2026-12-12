import Image, { getImageProps } from "next/image";
import { canOptimizeImage } from "@/lib/image";
import { useTranslation } from "react-i18next";
import { BrandMark, BrandName } from "@/components/layout/logo";

// Rasmlar backenddan keladi: next.config.ts images.remotePatterns dagi domen bo'lsa optimallashtiriladi (lib/image.ts).
// sizes — test ekrani: mobilda to'liq kenglik, kompyuterda o'ng ustun (max-w-350 setkaning ~45%)
// onZoom berilsa rasm bosiladigan bo'ladi (to'liq ekranda ochiladi)
const SIZES = "(min-width: 1400px) 600px, (min-width: 1024px) 45vw, 100vw";

// Keyingi savollar rasmi oldindan yuklanadi (o'quvchi joriy savolni o'qiyotganda): <QuestionImage> bilan
// aynan bir xil srcSet/sizes — brauzer ekraniga mos o'lchamni tanlaydi va keshdan darhol ko'rsatadi
const preloaded = new Set<string>();
export const preloadQuestionImage = (src: string | null | undefined) => {
  if (!src || typeof window === "undefined" || preloaded.has(src)) return;
  preloaded.add(src);
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: SIZES, unoptimized: !canOptimizeImage(src) });
  const img = new window.Image();
  img.decoding = "async";
  if (props.sizes) img.sizes = props.sizes;
  if (props.srcSet) img.srcset = props.srcSet;
  img.src = props.src;
};

export const QuestionImage = ({
  src,
  alt,
  noImage,
  zoomLabel,
  onZoom,
}: {
  src: string | null;
  alt: string;
  noImage: string;
  zoomLabel?: string;
  onZoom?: () => void;
}) => {
  const box = "relative flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-3xl border border-line bg-img";
  if (!src) return <BrandPlaceholder label={noImage} />;

  const img = (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized={!canOptimizeImage(src)}
      sizes={SIZES}
      className="object-contain"
    />
  );
  if (!onZoom) return <div className={box}>{img}</div>;
  return (
    <button
      type="button"
      onClick={onZoom}
      aria-haspopup="dialog"
      aria-label={zoomLabel}
      className={`${box} cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy`}
    >
      {img}
    </button>
  );
};

// Rasmsiz savol: bo'sh joy o'rniga brend kartasi — belgi, UzPrava nomi va shior (login sahifasidagi bilan bir xil matn).
// Mobilda ixcham chiziq (javoblar pastga surilib ketmasin), kompyuterda rasm o'rnidagi 4:3 karta
const BrandPlaceholder = ({ label }: { label: string }) => {
  const { t } = useTranslation();
  return (
    <div
      role="img"
      aria-label={label}
      className="relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-3xl bg-navy px-5 py-4 text-white lg:aspect-4/3 lg:flex-col lg:gap-5 lg:px-8"
    >
      <BrandMark tone="dark" className="h-10 w-auto flex-none lg:h-20" />
      <div className="flex min-w-0 flex-col gap-0.5 lg:items-center lg:gap-3 lg:text-center">
        <BrandName tone="dark" className="text-lg leading-tight lg:text-4xl" />
        <p className="m-0 text-sm leading-snug font-bold text-pale lg:max-w-90 lg:text-xl">
          {t("loginUi.heroStart")} <span className="text-accent">{t("loginUi.heroAccent")}</span> {t("loginUi.heroEnd")}
        </p>
      </div>
    </div>
  );
};
