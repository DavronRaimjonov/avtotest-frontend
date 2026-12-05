// Refresh token bir martalik (backend rotation): bir xil token bilan ikkita parallel refresh "qayta ishlatish" deb
// hisoblanadi va foydalanuvchining barcha sessiyalari o'chiriladi. Shuning uchun refresh barcha vkladkalar
// orasida ham bittadan bajariladi: navigator.locks (Web Locks API), u yo'q eski brauzerlarda — localStorage qulfi
const LOCK_NAME = "avtotest-auth-refresh";
const STORAGE_KEY = "auth_refresh_lock";
// Qulf egasi vkladka yopilib qolsa ham shuncha vaqtdan keyin bo'shaydi (refresh so'rovi timeout'idan uzunroq)
const STORAGE_LOCK_TTL_MS = 25_000;
const POLL_MS = 150;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type StoredLock = { id: string; exp: number };

const readLock = (): StoredLock | null => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as StoredLock | null;
    return value && typeof value.id === "string" && typeof value.exp === "number" ? value : null;
  } catch {
    return null;
  }
};

// Zaxira: localStorage atomar emas, shuning uchun yozgandan keyin bir oz kutib, qulf hali biznikimi tekshiriladi
const withStorageLock = async <T>(task: () => Promise<T>): Promise<T> => {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const deadline = Date.now() + STORAGE_LOCK_TTL_MS;
  let acquired = false;
  try {
    while (!acquired && Date.now() < deadline) {
      const current = readLock();
      if (current && current.exp > Date.now()) {
        await sleep(POLL_MS);
        continue;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ id, exp: Date.now() + STORAGE_LOCK_TTL_MS }));
      await sleep(50);
      acquired = readLock()?.id === id;
    }
  } catch {
    // localStorage yopiq (maxfiy rejim va h.k.) — faqat shu vkladka ichidagi single-flight qoladi
  }
  try {
    return await task();
  } finally {
    try {
      if (readLock()?.id === id) localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }
};

// task qulf ichida bajariladi: boshqa vkladka refresh qilayotgan bo'lsa, u tugaguncha kutiladi
export const withRefreshLock = <T>(task: () => Promise<T>): Promise<T> => {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    // request() callback natijasini qaytaradi (lib.dom tipi uni Promise<Promise<T>> deb ko'rsatadi)
    return navigator.locks.request(LOCK_NAME, { mode: "exclusive" }, task) as unknown as Promise<T>;
  }
  if (typeof localStorage !== "undefined") return withStorageLock(task);
  return task();
};
