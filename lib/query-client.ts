import { isServer, type Query, QueryClient } from "@tanstack/react-query";
import { cache } from "react";

const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  });

// Serverda: har bir so'rov uchun bitta client
const getServerQueryClient = cache(makeQueryClient);

let browserQueryClient: QueryClient | undefined;

export const getQueryClient = () => {
  if (isServer) return getServerQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
};

// Foydalanuvchiga tegishli kesh (kalitning birinchi qismi): kirish/chiqishda butunlay o'chiriladi
const USER_SCOPED_KEYS = new Set(["me", "attempts", "orders", "group-tests"]);

const isUserScoped = (query: Query) => USER_SCOPED_KEYS.has(String(query.queryKey[0]));

// Kirish va har qanday chiqish (tugma, sessiya tugashi) dan keyin: oldingi foydalanuvchi ma'lumotlari o'chiriladi,
// katalog (variantlar, mavzular — kirganga natija bilan keladi) boshlang'ich holatga qaytib, faol bo'lsa qayta so'raladi.
// O'chirilgan faol so'rovlar komponent qayta chizilganda (hasSession o'zgaradi) yangidan quriladi
export const resetSessionCache = (queryClient: QueryClient) => {
  queryClient.removeQueries({ predicate: isUserScoped });
  void queryClient.resetQueries({ predicate: (query) => !isUserScoped(query) });
};
