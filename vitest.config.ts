import { defineConfig } from 'vitest/config';

// Тесты пока только на чистые функции и константы из shared/ — без Nuxt, базы и Twitch.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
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
        'shared/achievements.ts',
        'shared/admin.ts',
        'shared/bosses.ts',
        'shared/combat.ts',
        'shared/commands.ts',
        'shared/events/**',
        'shared/features.ts',
        'shared/heroes.ts',
        'shared/seasons.ts',
        'shared/settings.ts',
        'shared/testEvents.ts',
        'shared/tower.ts',
        'shared/towerBonus.ts',
        'shared/twitch.ts',
        'shared/viewers.ts',
        'shared/widgets.ts',
      ],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 80,
        statements: 90,
      },
    },
  },
});
