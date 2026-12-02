// Тестовая база для тестов бота: отдельный файл data/vitest.db, схема из prisma/schema.prisma.
// Боевую и dev-базу тесты не трогают: адрес задан в vitest.config.ts (test.env.DATABASE_URL).
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

export const TEST_DATABASE_URL = 'file:./data/vitest.db';
const files = ['data/vitest.db', 'data/vitest.db-wal', 'data/vitest.db-shm'];

const cleanup = () => {
  for (const file of files) rmSync(file, { force: true });
};

export default function setup() {
  cleanup();
  execSync('pnpm exec prisma db push', {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  return cleanup;
}
