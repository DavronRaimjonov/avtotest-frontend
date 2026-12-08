import { dehydrate, HydrationBoundary, QueryClient, type QueryKey } from "@tanstack/react-query";
import type { ReactNode } from "react";

export interface PrefetchQuery {
  queryKey: QueryKey;
  queryFn: () => Promise<unknown>;
}

// Ommaviy sahifa ma'lumotini serverda oladi va client komponentning useQuery keshiga beradi:
// HTML'da kontent darhol bo'ladi (qidiruv tizimlari JS'siz ham ko'radi), brauzer qayta so'ramaydi.
// Kalit client hook'dagi bilan bir xil bo'lishi shart (lib/query-keys). Backend javob bermasa xato
// keshga yozilmaydi — client komponent odatdagidek o'zi so'raydi
export const Prefetch = async ({ queries, children }: { queries: PrefetchQuery[]; children: ReactNode }) => {
  const queryClient = new QueryClient();
  await Promise.all(queries.map((q) => queryClient.prefetchQuery({ ...q, staleTime: 60_000 })));
  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
};
