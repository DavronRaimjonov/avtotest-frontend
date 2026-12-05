import { connection } from "next/server";
import { Suspense } from "react";

// Hech narsa chizmaydi: sahifa ataylab so'rov paytida ham chiziladi deb belgilaydi. generateMetadata dinamik
// params'ni (belgi, kartochka slug'i) o'qiganda kerak — aks holda cacheComponents "blocking metadata" xatosini beradi.
// Suspense ichida — sahifaning statik qobig'i (App Shell) o'zgarmaydi
const Connection = async () => {
  await connection();
  return null;
};

export const DynamicMarker = () => (
  <Suspense>
    <Connection />
  </Suspense>
);
