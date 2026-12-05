// next.config.ts va brauzer kodi uchun umumiy (alias'siz import — next.config.ts ham ishlata oladi).
// Optimallashtiriladigan rasmlar: backend origin'idagi /uploads/** (savol rasmlari, jpg/png).
// Lokal/ichki tarmoq manzillari (localhost:4002 — dev) Next image optimizer tomonidan bloklanadi
// (images.dangerouslyAllowLocalIP), shuning uchun ular optimallashtirilmaydi — <img> o'zicha yuklanadi
export const IMAGE_UPLOADS_PATH = "/uploads/";

const PRIVATE_HOST =
  /^(localhost|0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])$|\.local$/;

export const optimizableImageOrigin = (apiUrl: string | undefined): URL | null => {
  if (!apiUrl) return null;
  try {
    const url = new URL(apiUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return PRIVATE_HOST.test(url.hostname) ? null : url;
  } catch {
    // Nisbiy API manzili (/api) — rasm manzili ham to'liq kelmaydi, optimallashtirilmaydi
    return null;
  }
};
