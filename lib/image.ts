import { API_URL } from "./constants";
import { IMAGE_UPLOADS_PATH, optimizableImageOrigin } from "./image-hosts";

const ORIGIN = optimizableImageOrigin(API_URL)?.origin ?? null;

// next/image optimallashtira oladimi: backend /uploads/** dagi raster rasm (next.config.ts remotePatterns bilan bir xil).
// SVG (yo'l belgilari), boshqa domen (Telegram avatar) va lokal backend — unoptimized
export const canOptimizeImage = (src: string | null | undefined) => {
  if (!src || !ORIGIN) return false;
  try {
    const url = new URL(src);
    return url.origin === ORIGIN && url.pathname.startsWith(IMAGE_UPLOADS_PATH) && !/\.svg$/i.test(url.pathname);
  } catch {
    return false;
  }
};
