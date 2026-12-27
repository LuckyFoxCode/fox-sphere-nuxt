// Лимит запросов к публичным данным, вошедшему зрителю и Twitch Extension: VM маленькая.
// Один IP получает 120 запросов в минуту на /api/public/* и GET /api/ext/*, 60 на /api/me/* и POST /api/ext/*
// (для мутаций расширения дополнительно действует лимит 30/мин по twitchId после проверки JWT).
// Админка (/api/admin/*) под лимит не попадает: туда пускает только вход. За Caddy настоящий адрес в X-Forwarded-For.
import { createRateLimiter } from '../../shared/rateLimit';

const WINDOW_MS = 60_000;
const publicLimiter = createRateLimiter(120, WINDOW_MS);
const meLimiter = createRateLimiter(60, WINDOW_MS);
const extReadLimiter = createRateLimiter(120, WINDOW_MS);
const extWriteIpLimiter = createRateLimiter(60, WINDOW_MS);

export default defineEventHandler((event) => {
  const path = (event.path.split('?')[0] ?? '').toLowerCase();
  const isExt = path.startsWith('/api/ext/');
  // CORS preflight не тратит квоту запросов
  if (isExt && event.method === 'OPTIONS') return;

  const limiter = path.startsWith('/api/public/')
    ? publicLimiter
    : path.startsWith('/api/me/')
      ? meLimiter
      : isExt
        ? event.method === 'GET'
          ? extReadLimiter
          : extWriteIpLimiter
        : null;
  if (!limiter) return;

  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown';
  const result = limiter.hit(ip);
  if (result.ok) return;
  setHeader(event, 'retry-after', result.retryAfterSec);
  if (isExt) {
    throw createError({
      statusCode: 429,
      statusMessage: 'RATE_LIMITED',
      data: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a minute.' },
    });
  }
  throw createError({
    statusCode: 429,
    statusMessage: 'Too Many Requests',
    data: { error: 'Слишком много запросов. Подождите минуту.' },
  });
});
