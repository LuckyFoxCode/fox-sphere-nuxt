import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';

const DEV_API_TARGET = 'http://localhost:3001';
const ROOT_DEV_ENV = fileURLToPath(new URL('../.env.development', import.meta.url));

function readEnvValue(filePath: string, key: string): string {
  if (!existsSync(filePath)) return '';
  const raw = readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    if (trimmed.slice(0, eq).trim() !== key) continue;
    return trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
  }
  return '';
}

function devLiveTokenPlugin(): Plugin {
  return {
    name: 'fox-sphere-dev-live-token',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev_live_token', (_req, res) => {
        const secret = readEnvValue(ROOT_DEV_ENV, 'TWITCH_EXT_SECRET');
        const userId = readEnvValue(ROOT_DEV_ENV, 'TWITCH_USER_ID');
        if (!secret || !userId) {
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Missing TWITCH_EXT_SECRET or TWITCH_USER_ID in .env.development' }));
          return;
        }
        const now = Math.floor(Date.now() / 1000);
        const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
        const payload = Buffer.from(
          JSON.stringify({
            exp: now + 300,
            channel_id: userId,
            opaque_user_id: `U${userId}`,
            user_id: userId,
            role: 'broadcaster',
          }),
        ).toString('base64url');
        const sig = createHmac('sha256', Buffer.from(secret, 'base64'))
          .update(`${header}.${payload}`)
          .digest('base64url');
        res.statusCode = 200;
        res.setHeader('content-type', 'application/json');
        res.setHeader('cache-control', 'no-store');
        res.end(JSON.stringify({ ok: true, token: `${header}.${payload}.${sig}` }));
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [vue(), devLiveTokenPlugin()],
  server: {
    host: 'localhost',
    port: 8080,
    strictPort: true,
    cors: true,
    proxy: {
      '/api/ext': {
        target: DEV_API_TARGET,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        video_overlay: fileURLToPath(new URL('./video_overlay.html', import.meta.url)),
      },
    },
  },
});
