import { defineConfig } from 'vitest/config';

// Тесты пока только на чистые функции и константы из shared/ — без Nuxt, базы и Twitch.
export default defineConfig({
  // Алиас Nuxt для тестов чистых функций из app/utils
  resolve: {
    alias: {
      '~': new URL('./app', import.meta.url).pathname,
      '#shared': new URL('./shared', import.meta.url).pathname,
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Тесты бота работают на отдельной временной базе (tests/bot/globalSetup.ts), по очереди: база одна на всех
    globalSetup: ['tests/bot/globalSetup.ts'],
    env: { DATABASE_URL: 'file:./data/vitest.db' },
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary'],
      // Считаем весь shared/, кроме «долга»: файлов, на которые тестов ещё нет.
      // Файл без теста сразу краснит проверку: напиши на него тест или осознанно добавь в долг.
      // Написал тесты на файл из долга — убери его из exclude, планка начнёт его защищать.
      // Перенёс файл из долга в другую папку — поправь путь здесь (иначе проверка покраснеет).
      include: ['shared/**/*.ts'],
      exclude: [
        'shared/i18n/**',
        'shared/siteText/**',
      ],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90,
      },
    },
  },
});
