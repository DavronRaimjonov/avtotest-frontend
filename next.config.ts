import type { NextConfig } from "next";
import { IMAGE_UPLOADS_PATH, optimizableImageOrigin } from "./lib/image-hosts";

// Savol rasmlari backend'dan (NEXT_PUBLIC_API_URL origin'i, /uploads/**) — next/image optimallashtiradi.
// Lokal backend (localhost) ro'yxatga kirmaydi: komponentlar ularni unoptimized ko'rsatadi (lib/image.ts)
const imageOrigin = optimizableImageOrigin(process.env.NEXT_PUBLIC_API_URL);

// Xavfsizlik sarlavhalari. Qat'iy script-src CSP qo'yilmagan — Next inline skriptlarini buzadi.
// Iframe: faqat Telegram Web (web.telegram.org Mini App'ni iframe ichida ochadi; mobil/desktop ilovalar — WebView).
// CSP frame-ancestors bor joyda brauzerlar X-Frame-Options'ni e'tiborsiz qoldiradi; DENY — faqat eski brauzerlar uchun
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors https://web.telegram.org" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  // Docker uchun: .next/standalone ga faqat kerakli fayllar yig'iladi
  output: "standalone",
  // Telegram Mini App'ni lokal sinash: sayt cloudflared tunnel orqali ochiladi (faqat dev serverga ta'sir qiladi)
  allowedDevOrigins: ["*.trycloudflare.com"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: imageOrigin
      ? [
          {
            protocol: imageOrigin.protocol === "https:" ? "https" : "http",
            hostname: imageOrigin.hostname,
            port: imageOrigin.port,
            pathname: `${IMAGE_UPLOADS_PATH}**`,
          },
        ]
      : [],
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
