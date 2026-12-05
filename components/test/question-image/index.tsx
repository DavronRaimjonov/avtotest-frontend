import Image from "next/image";
import { canOptimizeImage } from "@/lib/image";
import { ImageIcon } from "@/components/ui/icons";

// Rasmlar backenddan keladi: next.config.ts images.remotePatterns dagi domen bo'lsa optimallashtiriladi (lib/image.ts).
// sizes — test ekrani: mobilda to'liq kenglik, kompyuterda o'ng ustun (max-w-350 setkaning ~45%)
export const QuestionImage = ({ src, alt, noImage }: { src: string | null; alt: string; noImage: string }) => (
  <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden rounded-3xl border border-line bg-img">
    {src ? (
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized={!canOptimizeImage(src)}
        sizes="(min-width: 1400px) 600px, (min-width: 1024px) 45vw, 100vw"
        className="object-contain"
      />
    ) : (
      <span className="flex flex-col items-center gap-2 text-sm font-semibold text-muted">
        <ImageIcon size={40} className="text-subtle" />
        {noImage}
      </span>
    )}
  </div>
);
