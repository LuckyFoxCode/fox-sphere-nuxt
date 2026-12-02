// Для внешнего монитора (UptimeRobot): 200, если сайт, база и бот отвечают, иначе 503. Секретов в ответе нет.
// Бот живёт в другом процессе, порт сокета наружу закрыт, поэтому спрашиваем его отсюда, с самой VM.
import { resolveSocketPort } from '../../shared/events';
import { summarizeHealth } from '../../shared/health';

export default defineEventHandler(async (event) => {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {
    db = false;
  }

  let bot: boolean | null = null;
  if (process.env.BOT_ENABLED === 'true') {
    const listen = process.env.SOCKET_HOST;
    const host = !listen || listen === '0.0.0.0' || listen === '::' ? '127.0.0.1' : listen;
    try {
      await $fetch(`http://${host}:${resolveSocketPort(process.env.SOCKET_PORT)}/health`, {
        timeout: 2000,
        retry: 0,
        responseType: 'text',
      });
      bot = true;
    } catch {
      bot = false;
    }
  }

  const health = summarizeHealth(db, bot);
  setHeader(event, 'cache-control', 'no-store');
  setResponseStatus(event, health.status === 'ok' ? 200 : 503);
  return health;
});
