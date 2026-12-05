import type { MetadataRoute } from "next";
import { LANGUAGES, SITE_URL } from "@/lib/constants";
import { localePath } from "@/lib/routes";

// Shaxsiy va test sahifalari qidiruvga kirmaydi (sahifalarning o'zida ham robots: noindex bor)
// "test/" va "result/" — oxirgi slash bilan, aks holda "/tests" ham yopilib qoladi (robots prefiks bo'yicha ishlaydi)
const PRIVATE_SEGMENTS = ["test/", "result/", "saved", "mistakes", "payment", "profile", "stats", "review", "login"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: PRIVATE_SEGMENTS.flatMap((s) => LANGUAGES.map((lang) => localePath(lang, `/${s}`))),
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
