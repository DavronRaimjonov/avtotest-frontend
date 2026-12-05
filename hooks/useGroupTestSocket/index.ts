"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import type { GroupStatusEvent } from "@/@types";
import { SOCKET_URL } from "@/lib/constants";
import { getAccessToken } from "@/request/token";

// Savol almashgandan keyin "viewing" shuncha kutib yuboriladi (ms)
const VIEWING_DEBOUNCE_MS = 400;

type Handlers = {
  // Admin boshladi / test yakunlandi / bekor qilindi — holat qayta olinadi
  onStatus: (event: GroupStatusEvent) => void;
  onKicked: () => void;
  // Shu akkaunt bilan test boshqa qurilmada ochildi (bitta akkaunt — bitta ulanish)
  onReplaced: () => void;
  // Server tokenni qabul qilmadi: holat so'rovi 401 bo'lsa axios tokenni yangilaydi, keyin qayta ulanamiz
  onUnauthorized: () => Promise<unknown>;
  // Tarmoq uzilib qayta ulangach — shu orada o'tkazib yuborilgan hodisalar o'rniga holat qayta olinadi
  onReconnect: () => void;
};

// Jamoaviy test real vaqt kanali: socket.io, namespace /group-tests. Faqat qatnashchi bo'lganda (enabled) ulanadi.
// Token har ulanishda cookie'dan o'qiladi — access token yangilangan bo'lsa qayta ulanish yangisi bilan ketadi.
// socket.io-client faqat kerak bo'lganda yuklanadi (dynamic import) — boshqa sahifalar bundle'iga kirmaydi
export const useGroupTestSocket = (testId: string, enabled: boolean, handlers: Handlers) => {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  // Oxirgi ochilgan savol: qayta ulangach adminga yana yuboriladi
  const viewingRef = useRef<number | null>(null);

  const onStatus = useEffectEvent((event: GroupStatusEvent) => handlers.onStatus(event));
  const onKicked = useEffectEvent(() => handlers.onKicked());
  const onReplaced = useEffectEvent(() => handlers.onReplaced());
  const onUnauthorized = useEffectEvent(() => handlers.onUnauthorized());
  const onReconnect = useEffectEvent(() => handlers.onReconnect());

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let first = true;
    let usedToken: string | undefined;
    let socket: Socket | null = null;

    const connect = async () => {
      const { io } = await import("socket.io-client");
      // Kutish paytida sahifadan chiqilgan yoki test o'zgargan
      if (!active) return;

      const s = io(`${SOCKET_URL}/group-tests`, {
        transports: ["websocket"],
        auth: (cb) => {
          usedToken = getAccessToken();
          cb({ token: usedToken ?? "", testId, as: "user" });
        },
      });
      socket = s;
      socketRef.current = s;

      s.on("connect", () => {
        setConnected(true);
        if (viewingRef.current !== null) s.emit("viewing", { questionId: viewingRef.current });
        if (!first) onReconnect();
        first = false;
      });
      s.on("disconnect", () => setConnected(false));
      s.on("status", (event: GroupStatusEvent) => onStatus(event));
      // Lobbyga kimdir qo'shildi/chiqdi — qatnashchilar soni uchun holat qayta olinadi
      s.on("participants", () => onReconnect());

      // Server ulanishni o'zi uzadi — qayta ulanmaymiz
      const stop = (handler: () => void) => () => {
        active = false;
        s.disconnect();
        handler();
      };
      s.on("kicked", stop(onKicked));
      s.on("replaced", stop(onReplaced));

      s.on("unauthorized", async () => {
        const before = usedToken;
        await onUnauthorized().catch(() => undefined);
        const token = getAccessToken();
        // Faqat token haqiqatan yangilangan bo'lsa (aks holda cheksiz aylanib qoladi)
        if (active && token && token !== before) s.connect();
      });
    };
    // Kutubxona yuklanmasa (tarmoq) — socketsiz ishlaydi: holat baribir vaqti-vaqti bilan so'raladi
    connect().catch(() => undefined);

    return () => {
      active = false;
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
      socketRef.current = null;
      setConnected(false);
    };
  }, [testId, enabled]);

  // O'quvchi savolni ochdi — admin jadvalida yonib turadi. Server 5 soniyada 10 tadan ortiq "viewing"ni jim
  // tashlab yuboradi: savollar tez varaqlanganda faqat oxirgisi (to'xtagandan keyin) yuboriladi
  const viewingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (viewingTimer.current) clearTimeout(viewingTimer.current);
    },
    [],
  );
  const emitViewing = useCallback((questionId: number) => {
    viewingRef.current = questionId;
    if (viewingTimer.current) clearTimeout(viewingTimer.current);
    viewingTimer.current = setTimeout(() => {
      viewingTimer.current = null;
      const socket = socketRef.current;
      if (socket?.connected && viewingRef.current !== null) socket.emit("viewing", { questionId: viewingRef.current });
    }, VIEWING_DEBOUNCE_MS);
  }, []);

  return { connected, emitViewing };
};
