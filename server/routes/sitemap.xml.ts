// sitemap.xml: только публичные страницы сайта (shared/seo.ts).
import { buildSitemap, normalizeSiteUrl } from '../../shared/seo';

export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'application/xml; charset=utf-8');
  setHeader(event, 'cache-control', 'public, max-age=3600');
  return buildSitemap(normalizeSiteUrl(process.env.SITE_URL));
});
