import type { MetadataRoute } from "next";

// Telefonda "Bosh ekranga qo'shish" va qidiruv tizimlari uchun ilova ma'lumoti
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UzPrava — avtotest",
    short_name: "UzPrava",
    description: "Haydovchilik guvohnomasi imtihoniga onlayn tayyorgarlik: testlar, yo‘l belgilari, darslik.",
    start_url: "/",
    display: "standalone",
    background_color: "#0E1A3A",
    theme_color: "#0E1A3A",
    icons: [
      { src: "/uzb/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/uzb/apple-icon.png", sizes: "1024x1024", type: "image/png" },
    ],
  };
}
