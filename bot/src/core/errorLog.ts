// Журнал ошибок бота и защита от падения. logError никогда не бросает сама: запись в журнал не должна
// ронять бота ещё раз. Правила (отпечаток, лимиты) — в shared/errorLog.ts.
import {
  DEDUPE_WINDOW_MS,
  KEEP_DAYS,
  KEEP_ROWS,
  buildEntry,
  createStormDetector,
  createWriteBudget,
  type ErrorLevel,
} from '../../../shared/errorLog';
import { prisma } from './db';

const budget = createWriteBudget();

/** Записать ошибку в консоль и в базу. where — по-русски, где случилось («команда !spin», «EventSub follow») */
export const logError = async (where: string, error: unknown, level: ErrorLevel = 'error'): Promise<void> => {
  console.error(`[bot] ${where}:`, error);
  // fatal пишем всегда: после него процесс всё равно перезапустится
  if (level !== 'fatal' && !budget()) return;
  try {
    const entry = buildEntry('bot', level, where, error);
    const since = new Date(Date.now() - DEDUPE_WINDOW_MS);
    const same = await prisma.errorLog.findFirst({
      where: { fingerprint: entry.fingerprint, source: entry.source, lastAt: { gte: since } },
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    if (same) {
      await prisma.errorLog.update({
        where: { id: same.id },
        data: { count: { increment: 1 }, lastAt: new Date(), level: entry.level },
      });
      return;
    }
    await prisma.errorLog.create({ data: entry });
  } catch (writeError) {
    // База недоступна или таблицы ещё нет (не выполнен db:push): остаётся только консоль
    console.error('[bot] журнал ошибок не записан:', writeError);
  }
};

/** Старые строки долой: срок и общий лимит. Вызывается при старте и раз в сутки */
export const pruneErrorLog = async (): Promise<void> => {
  try {
    await prisma.errorLog.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } } });
    const extra = await prisma.errorLog.findMany({
      orderBy: { id: 'desc' },
      skip: KEEP_ROWS,
      take: 1,
      select: { id: true },
    });
    if (extra[0]) await prisma.errorLog.deleteMany({ where: { id: { lte: extra[0].id } } });
  } catch (error) {
    console.error('[bot] чистка журнала ошибок не удалась:', error);
  }
};

/**
 * Защита от падения. Непойманный отказ промиса (обычно ошибка в одной команде) пишем в журнал и живём дальше.
 * Непойманное исключение оставляет процесс в неизвестном состоянии: пишем и выходим с кодом 1,
 * systemd (Restart=always) поднимает бота заново за пять секунд. Шторм отказов подряд тоже перезапускает.
 */
export const installCrashGuards = (onBeforeExit: () => Promise<void> = async () => {}): void => {
  const isStorm = createStormDetector();
  let exiting = false;

  const exitSoon = async (code: number) => {
    if (exiting) return;
    exiting = true;
    // Не зависнуть на выходе: через 3 секунды выходим при любом раскладе
    setTimeout(() => process.exit(code), 3000).unref();
    try {
      await onBeforeExit();
    } catch (error) {
      console.error('[bot] не удалось аккуратно закрыться:', error);
    }
    process.exit(code);
  };

  process.on('unhandledRejection', (reason) => {
    void (async () => {
      const storm = isStorm();
      await logError('необработанный отказ', reason, storm ? 'fatal' : 'error');
      if (storm) await exitSoon(1);
    })();
  });

  process.on('uncaughtException', (error) => {
    void (async () => {
      await logError('необработанное исключение', error, 'fatal');
      await exitSoon(1);
    })();
  });
};
