"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateOrderBody } from "@/@types";
import { notifyApiError } from "@/generics/notification";
import { currentLang } from "@/i18n";
import { useRouter } from "@/hooks/useRouter";
import { getErrorCode } from "@/lib/helpers";
import { ROUTES } from "@/lib/routes";
import { tgOpenLink } from "@/lib/telegram";
import { createOrder } from "../billing";

// Buyurtma → Click / Payme sahifasiga shu tabda o'tiladi. Sahifa almashguncha tugma bloklanib turadi
// (isPending + redirecting), shuning uchun ikki marta bosilmaydi
// Mini App'da to'lov sahifasi tashqi brauzerda ochiladi (WebApp.openLink), sayt esa to'lov natijasi sahifasiga o'tib
// holatni kutadi — Mini App'ga qaytilganda buyurtma qayta so'raladi (components/telegram-mini-app)
export const useCreateOrderMutation = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationKey: ["orders", "create"],
    mutationFn: (body: Omit<CreateOrderBody, "lang">) => createOrder({ ...body, lang: currentLang() }),
    onSuccess: (order) => {
      if (tgOpenLink(order.paymentUrl)) router.push(ROUTES.paymentResult(order.id));
      else window.location.href = order.paymentUrl;
    },
    onError: (error) => {
      // Tarif "Tez kunda" bo'lib qolgan yoki yashirilgan — ro'yxat yangilanadi
      if (getErrorCode(error) === "PLAN_NOT_AVAILABLE") {
        queryClient.invalidateQueries({ queryKey: ["plans"] });
      }
      // PAYMENT_PROVIDER_DISABLED, TOO_MANY_REQUESTS, UNAUTHORIZED
      notifyApiError(error);
    },
  });
};
