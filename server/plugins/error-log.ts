// Ошибки сайта (необработанные в API и страницах) тоже попадают в журнал админки.
// Ожидаемые отказы (401, 404, 429 и другие 4xx) не записываем: это не поломки.
import {
  DEDUPE_WINDOW_MS,
  buildEntry,
  createWriteBudget,
} from '../../shared/errorLog';

const budget = createWriteBudget();

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('error', async (error, { event }) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status < 500) return;
    if (!budget()) return;
    try {
      const path = event ? (event.path.split('?')[0] ?? '') : 'вне запроса';
      const version = useRuntimeConfig().public.appVersion || null;
      const entry = buildEntry('web', 'error', `${event?.method ?? ''} ${path}`.trim(), error, version);
      // Ищем только среди открытых: повтор архивной ошибки должен всплыть новой записью
      const same = await prisma.errorLog.findFirst({
        where: { fingerprint: entry.fingerprint, source: 'web', resolvedAt: null, lastAt: { gte: new Date(Date.now() - DEDUPE_WINDOW_MS) } },
        orderBy: { id: 'desc' },
        select: { id: true },
      });
      if (same) {
        await prisma.errorLog.update({
          where: { id: same.id },
          data: { count: { increment: 1 }, lastAt: new Date(), version: entry.version },
        });
        return;
      }
      await prisma.errorLog.create({ data: entry });
    } catch (writeError) {
      console.error('[web] журнал ошибок не записан:', writeError);
    }
  });
});
