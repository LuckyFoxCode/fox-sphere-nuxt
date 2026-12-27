import pkg from './package.json' with { type: 'json' };
import { normalizeSiteUrl } from './shared/seo';

// Адрес сайта для превью ссылок (og:image должен быть абсолютным). Читается при сборке из .env.production
const siteUrl = normalizeSiteUrl(process.env.SITE_URL);
const siteDescription = 'Сайт Twitch-канала luckyfoxcode: команды бота, игры, герои и экономика чата.';

export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },
  // Иконка вкладки: лапка, как в логотипе сайта и в админке
  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      // Превью ссылок (Telegram, Discord, соцсети): роботы не запускают JS, поэтому теги лежат прямо в странице
      meta: [
        { name: 'description', content: siteDescription },
        { name: 'theme-color', content: '#1c1917' },
        { property: 'og:site_name', content: 'Fox Sphere' },
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: 'Fox Sphere' },
        { property: 'og:description', content: siteDescription },
        { property: 'og:image', content: `${siteUrl}/og.png` },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
    },
  },
  // Пока JS грузится, вместо белого экрана тёмная заставка (app/spa-loading-template.html)
  spaLoadingTemplate: true,
  // Nuxt UI нужен только админке (/admin). Он же подключает плагин Tailwind для Vite
  modules: ['@pinia/nuxt', '@nuxt/ui'],
  // Тема админки всегда тёмная, шрифты локальные: ни переключатель темы, ни загрузка шрифтов не нужны
  ui: { colorMode: false, fonts: false },
  // Стили оверлеев. Стили админки (assets/css/admin.css) подключают только её layout'ы
  css: ['~/assets/css/main.css'],
  // Оверлей — только клиентский рендер (OBS browser source). Админка тоже: данные идут через API после входа
  routeRules: {
    '/overlay/**': { ssr: false },
    '/dev/**': { ssr: false },
    // Сайт для зрителей: тоже только клиентский рендер, сервер на VM с 1 ГБ отдаёт лишь JSON
    '/': { ssr: false },
    '/me': { ssr: false, headers: { 'X-Robots-Tag': 'noindex' } },
    '/privacy': { ssr: false },
    '/commands': { ssr: false },
    '/games': { ssr: false },
    '/heroes': { ssr: false },
    '/economy': { ssr: false },
    '/viewers': { ssr: false },
    '/u/**': { ssr: false, headers: { 'X-Robots-Tag': 'noindex' } },
    '/admin': { ssr: false },
    '/admin/**': { ssr: false },
  },
  // Файлы сборки сжимаются заранее (brotli и gzip): сервер на VM отдаёт готовое и не тратит процессор на каждый запрос
  nitro: { compressPublicAssets: { gzip: true, brotli: true } },
  // Только для dev-сервера (например, smoke-тест Twitch Extension через временный туннель cloudflared)
  vite: { server: { allowedHosts: ['.trycloudflare.com'] } },
  // Компоненты без префикса папки: <StickerFrame>, <OverlayHeader>
  components: [{ path: '~/components', pathPrefix: false }],
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL,
    // Секреты (INTERNAL_SECRET, ADMIN_SESSION_SECRET) сервер читает из process.env: здесь они попали бы в сборку
    public: {
      // Версия проекта: показывается в админке и считает ярлык NEW (shared/features.ts)
      appVersion: pkg.version,
      // Socket.io-сервер бота. Пустой socketUrl → тот же хост страницы + socketPort
      socketPort: Number(process.env.SOCKET_PORT) || 3002,
      socketUrl: process.env.SOCKET_URL || '',
    },
  },
});
