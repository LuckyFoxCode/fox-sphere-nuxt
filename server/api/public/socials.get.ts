// Ссылки подвала сайта. Без входа; в ответе только kind, url и label, заданные владельцем в админке.
import type { SocialLink } from '../../../shared/socials';

export default defineEventHandler(async (event): Promise<{ links: SocialLink[] }> => {
  setHeader(event, 'cache-control', 'public, max-age=60');
  return memo('public-socials', 60_000, async () => ({ links: await getSocials() }));
});
