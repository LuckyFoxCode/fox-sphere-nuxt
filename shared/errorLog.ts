// Журнал ошибок: чистые правила, общие для бота, сайта и админки (без базы и Twitch, поэтому покрыты тестами).
export const ERROR_SOURCES = ['bot', 'web'] as const;
export type ErrorSource = (typeof ERROR_SOURCES)[number];
export type ErrorLevel = 'error' | 'fatal';

/** Одинаковая ошибка в течение этого окна увеличивает счётчик, а не добавляет строку */
export const DEDUPE_WINDOW_MS = 10 * 60_000;
/** Строки старше этого срока и сверх лимита удаляются */
export const KEEP_DAYS = 30;
export const KEEP_ROWS = 1000;
/** Не больше стольких записей в минуту на процесс: шторм ошибок не должен забить базу */
export const MAX_WRITES_PER_MINUTE = 30;
/** Столько непойманных отказов (unhandledRejection) за минуту — повод перезапуститься */
export const RESTART_AFTER_REJECTIONS = 10;

const MAX_MESSAGE = 500;
const MAX_STACK = 4000;
const MAX_WHERE = 120;

export type ErrorLogEntry = {
  source: ErrorSource;
  level: ErrorLevel;
  place: string;
  message: string;
  stack: string | null;
  fingerprint: string;
};

const cut = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Текст из чего угодно, что могли бросить: Error, строка, объект */
export const describeError = (error: unknown): { message: string; stack: string | null } => {
  if (error instanceof Error) return { message: error.message || error.name, stack: error.stack ?? null };
  if (typeof error === 'string') return { message: error, stack: null };
  try {
    return { message: JSON.stringify(error) ?? String(error), stack: null };
  } catch {
    return { message: String(error), stack: null };
  }
};

/** Отпечаток: где случилось + сообщение без чисел (id, таймстемпы), чтобы «Viewer 5» и «Viewer 6» были одной ошибкой */
export const fingerprintOf = (where: string, message: string): string =>
  `${where}|${message.replace(/\d+/g, '#').slice(0, 160)}`;

export const buildEntry = (
  source: ErrorSource,
  level: ErrorLevel,
  where: string,
  error: unknown,
): ErrorLogEntry => {
  const { message, stack } = describeError(error);
  const cleanWhere = cut(where, MAX_WHERE);
  return {
    source,
    level,
    place: cleanWhere,
    message: cut(message, MAX_MESSAGE),
    stack: stack ? cut(stack, MAX_STACK) : null,
    fingerprint: fingerprintOf(cleanWhere, message),
  };
};

/** Скользящее окно: можно ли писать ещё одну запись. Время подаётся снаружи */
export const createWriteBudget = (limit = MAX_WRITES_PER_MINUTE, windowMs = 60_000) => {
  let start = 0;
  let count = 0;
  return (now: number = Date.now()): boolean => {
    if (now - start >= windowMs) {
      start = now;
      count = 0;
    }
    count += 1;
    return count <= limit;
  };
};

/** Считает события за окно; true — порог достигнут (для перезапуска при шторме отказов) */
export const createStormDetector = (threshold = RESTART_AFTER_REJECTIONS, windowMs = 60_000) => {
  const times: number[] = [];
  return (now: number = Date.now()): boolean => {
    times.push(now);
    while (times.length > 0 && now - times[0]! >= windowMs) times.shift();
    return times.length >= threshold;
  };
};

export type AdminErrorLogRow = {
  id: number;
  createdAt: string;
  lastAt: string;
  source: ErrorSource;
  level: ErrorLevel;
  place: string;
  message: string;
  stack: string | null;
  count: number;
};

export type AdminErrorLog = { rows: AdminErrorLogRow[]; total: number; last24h: number };
