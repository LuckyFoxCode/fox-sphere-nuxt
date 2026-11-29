import { defineConfig } from 'vitest/config';

// Тесты пока только на чистые функции и константы из shared/ — без Nuxt, базы и Twitch.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
