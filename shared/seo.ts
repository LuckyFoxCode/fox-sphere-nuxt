// Поисковики и превью ссылок: robots.txt и sitemap.xml. Чистые функции, адрес сайта приходит снаружи (SITE_URL).

export const DEFAULT_SITE_URL = 'https://fox-sphere.duckdns.org';

// Публичные страницы для карты сайта. Профили /u/<ник>, /me и админка сюда не попадают
export const SITEMAP_PATHS = ['/', '/guide', '/commands', '/games', '/heroes', '/achievements', '/economy', '/viewers', '/changelog', '/privacy'] as const;

// Закрыто от поисковиков: админка, личная страница, вход, API и профили зрителей (ник найтись через поиск не должен)
export const ROBOTS_DISALLOW = ['/admin', '/me', '/auth', '/api', '/u/'] as const;

// Адрес без хвостового слэша. Пусто или не https/http-адрес — значение по умолчанию
export const normalizeSiteUrl = (value: string | undefined): string => {
  try {
    const url = new URL((value ?? '').trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return DEFAULT_SITE_URL;
    return url.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
};

export const buildRobots = (siteUrl: string): string =>
  ['User-agent: *', ...ROBOTS_DISALLOW.map((path) => `Disallow: ${path}`), '', `Sitemap: ${siteUrl}/sitemap.xml`, ''].join('\n');

export const buildSitemap = (siteUrl: string): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...SITEMAP_PATHS.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
