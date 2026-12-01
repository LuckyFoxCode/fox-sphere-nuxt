import { describe, expect, it } from 'vitest';
import { buildRobots, buildSitemap, DEFAULT_SITE_URL, normalizeSiteUrl, SITEMAP_PATHS } from '../../shared/seo';

describe('normalizeSiteUrl', () => {
  it('оставляет только origin: без пути и хвостового слэша', () => {
    expect(normalizeSiteUrl('https://example.com/')).toBe('https://example.com');
    expect(normalizeSiteUrl(' https://example.com/some/path?x=1 ')).toBe('https://example.com');
  });

  it.each([undefined, '', 'просто текст', 'javascript:alert(1)', 'ftp://example.com'])('%s даёт адрес по умолчанию', (value) => {
    expect(normalizeSiteUrl(value)).toBe(DEFAULT_SITE_URL);
  });
});

describe('robots и sitemap', () => {
  it('robots закрывает админку, личное и профили, и ссылается на карту сайта', () => {
    const text = buildRobots('https://example.com');
    for (const path of ['/admin', '/me', '/auth', '/api', '/u/']) expect(text).toContain(`Disallow: ${path}\n`);
    expect(text).toContain('Sitemap: https://example.com/sitemap.xml');
  });

  it('sitemap содержит публичные страницы и не содержит закрытых', () => {
    const xml = buildSitemap('https://example.com');
    for (const path of SITEMAP_PATHS) expect(xml).toContain(`<loc>https://example.com${path}</loc>`);
    expect(xml).not.toMatch(/\/(admin|me|u)[/<]/);
  });
});
