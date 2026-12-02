// Проверка «жив ли сайт»: чистое решение по результатам проверок, без сети и базы (тестируется).
export type HealthPart = 'ok' | 'down' | 'off';
export type Health = { status: 'ok' | 'down'; db: HealthPart; bot: HealthPart };

/** bot: off — бот выключен настройкой (BOT_ENABLED), это не поломка. Упала база или включённый бот — status down (HTTP 503) */
export const summarizeHealth = (db: boolean, bot: boolean | null): Health => {
  const botPart: HealthPart = bot === null ? 'off' : bot ? 'ok' : 'down';
  const dbPart: HealthPart = db ? 'ok' : 'down';
  return { status: db && botPart !== 'down' ? 'ok' : 'down', db: dbPart, bot: botPart };
};
