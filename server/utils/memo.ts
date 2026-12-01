// Маленький кэш в памяти процесса: один запрос к базе на всех посетителей за `ttlMs`.
// На VM с 1 ГБ это дешевле, чем читать SQLite на каждый заход. Ключ — строка, значение живёт до перезапуска.
const store = new Map<string, { until: number; value: unknown }>();

export const memo = async <T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> => {
  const hit = store.get(key);
  if (hit && hit.until > Date.now()) return hit.value as T;
  const value = await load();
  store.set(key, { until: Date.now() + ttlMs, value });
  return value;
};

// Сбросить кэш по ключу: после правки данных (например, зритель скрыл профиль) страница не должна ждать минуту
export const forgetMemo = (prefix: string): void => {
  for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key);
};
