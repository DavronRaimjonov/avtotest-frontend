import Image from "next/image";
import { canOptimizeImage } from "@/lib/image";
import { ImageIcon } from "@/components/ui/icons";

// Rasmlar backenddan keladi: next.config.ts images.remotePatterns dagi domen bo'lsa optimallashtiriladi (lib/image.ts).
// sizes — test ekrani: mobilda to'liq kenglik, kompyuterda o'ng ustun (max-w-350 setkaning ~45%)
// onZoom berilsa rasm bosiladigan bo'ladi (to'liq ekranda ochiladi)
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
  if (!src)
    return (
      <div className={box}>
        <span className="flex flex-col items-center gap-2 text-sm font-semibold text-muted">
          <ImageIcon size={40} className="text-subtle" />
          {noImage}
        </span>
      </div>
    );

  const img = (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized={!canOptimizeImage(src)}
      sizes="(min-width: 1400px) 600px, (min-width: 1024px) 45vw, 100vw"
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
