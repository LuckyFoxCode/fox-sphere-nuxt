// Генератор компактных медалей рангов (128x128 WebP) для Twitch Extension.
// Берёт чистые SVG из `app/components/icons/ranks/IconRank01..09.vue`, чтобы не тащить ~273 КБ SVG в JS-бандл.
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const EXT_DIR = resolve(SCRIPT_DIR, '..');
const REPO_ROOT = resolve(EXT_DIR, '..');
const RANKS_SRC_DIR = join(REPO_ROOT, 'app', 'components', 'icons', 'ranks');
const RANKS_OUT_DIR = join(EXT_DIR, 'public', 'ranks');

const ICON_SIZE = 128;
const QUALITY = 88;
const ALPHA_QUALITY = 95;

async function renderRankIcon(tier) {
  const num = String(tier).padStart(2, '0');
  const src = join(RANKS_SRC_DIR, `IconRank${num}.vue`);
  if (!existsSync(src)) {
    throw new Error(`Missing rank icon source: ${src}`);
  }
  const vueSource = readFileSync(src, 'utf8');
  const match = vueSource.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) {
    throw new Error(`No <svg> block found in ${src}`);
  }
  const svgBuf = Buffer.from(match[0], 'utf8');
  const out = join(RANKS_OUT_DIR, `rank-${num}.webp`);

  // Двухшаговый рендер: срезаем лишние прозрачные поля из viewBox SVG для ровного оптического размера
  const pngBuf = await sharp(svgBuf, { density: 288 }).png().toBuffer();
  const trimmedBuf = await sharp(pngBuf).trim({ threshold: 4 }).toBuffer();

  await sharp(trimmedBuf)
    .resize(ICON_SIZE - 8, ICON_SIZE - 8, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: 'lanczos3',
    })
    .extend({
      top: 4,
      bottom: 4,
      left: 4,
      right: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: QUALITY, alphaQuality: ALPHA_QUALITY, effort: 5 })
    .toFile(out);

  return statSync(out).size;
}

async function main() {
  rmSync(RANKS_OUT_DIR, { recursive: true, force: true });
  mkdirSync(RANKS_OUT_DIR, { recursive: true });

  let totalBytes = 0;
  for (let tier = 1; tier <= 9; tier++) {
    totalBytes += await renderRankIcon(tier);
  }

  console.log(
    `Generated 9 rank icons -> ${relative(REPO_ROOT, RANKS_OUT_DIR).replace(/\\/g, '/')} (${(totalBytes / 1024).toFixed(1)} KB total)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
