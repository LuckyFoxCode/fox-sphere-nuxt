// Лимит запросов к публичным данным и к вошедшему зрителю: страницы сайта открыты всем, а VM маленькая.
// Один IP получает 120 запросов в минуту на /api/public/* и 60 на /api/me/*. Админка (/api/admin/*) под лимит
// не попадает: туда пускает только вход. За Caddy настоящий адрес лежит в X-Forwarded-For.
import { createRateLimiter } from '../../shared/rateLimit';

const WINDOW_MS = 60_000;
const publicLimiter = createRateLimiter(120, WINDOW_MS);
const meLimiter = createRateLimiter(60, WINDOW_MS);

export default defineEventHandler((event) => {
  const path = (event.path.split('?')[0] ?? '').toLowerCase();
  const limiter = path.startsWith('/api/public/') ? publicLimiter : path.startsWith('/api/me/') ? meLimiter : null;
  if (!limiter) return;
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown';
  const result = limiter.hit(ip);
  if (result.ok) return;
  setHeader(event, 'retry-after', result.retryAfterSec);
  throw createError({ statusCode: 429, statusMessage: 'Too Many Requests', data: { error: 'Слишком много запросов. Подождите минуту.' } });
});
