// CORS + OPTIONS preflight строго для `/api/ext/*` (Twitch Extension iframe на `*.ext-twitch.tv`).
// `/api/admin/*` и `/api/me/*` этот middleware не трогает.
import { isAllowedExtOrigin } from '../../shared/extension';

export default defineEventHandler((event) => {
  const path = (event.path.split('?')[0] ?? '').toLowerCase();
  if (!path.startsWith('/api/ext/')) return;

  const origin = getHeader(event, 'origin');
  const allowLocalhost = process.env.NODE_ENV !== 'production';
  const allowed = isAllowedExtOrigin(origin, allowLocalhost);

  setHeader(event, 'vary', 'Origin');
  if (allowed && origin) {
    setHeader(event, 'access-control-allow-origin', origin);
    setHeader(event, 'access-control-allow-methods', 'GET, POST, OPTIONS');
    setHeader(event, 'access-control-allow-headers', 'Authorization, Content-Type');
    setHeader(event, 'access-control-max-age', 86400);
  }

  if (event.method === 'OPTIONS') {
    if (origin && !allowed) {
      throw createError({ statusCode: 403, statusMessage: 'Forbidden Origin' });
    }
    setResponseStatus(event, 204);
    return '';
  }
});
