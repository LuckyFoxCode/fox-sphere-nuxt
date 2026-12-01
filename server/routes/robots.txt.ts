// robots.txt: закрывает админку, личное и профили зрителей от поисковиков (shared/seo.ts).
import { buildRobots, normalizeSiteUrl } from '../../shared/seo';

export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8');
  setHeader(event, 'cache-control', 'public, max-age=3600');
  return buildRobots(normalizeSiteUrl(process.env.SITE_URL));
});
