// Лимит запросов по ключу (обычно IP) в окне времени. Хранит счётчики в памяти процесса: на одной VM этого
// достаточно, а перезапуск просто обнуляет окна. Чистая логика, время подаётся снаружи, поэтому тестируется.
export type RateLimiter = {
  // ok — запрос можно выполнять; retryAfterSec — через сколько секунд окно освободится (только при отказе)
  hit: (key: string, now?: number) => { ok: boolean; retryAfterSec: number };
};

export const createRateLimiter = (limit: number, windowMs: number, maxKeys = 5000): RateLimiter => {
  const windows = new Map<string, { start: number; count: number }>();

  const sweep = (now: number) => {
    for (const [key, entry] of windows) if (now - entry.start >= windowMs) windows.delete(key);
  };

  return {
    hit: (key, now = Date.now()) => {
      // Не даём таблице расти бесконечно, если ключей слишком много (например, перебор адресов)
      if (windows.size >= maxKeys) sweep(now);
      const entry = windows.get(key);
      if (!entry || now - entry.start >= windowMs) {
        windows.set(key, { start: now, count: 1 });
        return { ok: true, retryAfterSec: 0 };
      }
      entry.count += 1;
      if (entry.count <= limit) return { ok: true, retryAfterSec: 0 };
      return { ok: false, retryAfterSec: Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000)) };
    },
  };
};
