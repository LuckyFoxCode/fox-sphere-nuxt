// Генератор компактных миниатюр героев (180x180 WebP) для бандла Twitch Extension.
// Берёт один кадр из `public/assets/heroes/`:
//   - `front.webp` для стартовых героев, у которых есть портрет (assassin, robber, thug);
//   - первый кадр `idle.webp` для остальных 21 героя и всех эволюций (lv15/lv50).
// Исходники `_sprites-raw/` не используются.
import { mkdirSync, readdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const EXT_DIR = resolve(SCRIPT_DIR, '..');
const REPO_ROOT = resolve(EXT_DIR, '..');
const HEROES_SRC_DIR = join(REPO_ROOT, 'public', 'assets', 'heroes');
const THUMBS_OUT_DIR = join(EXT_DIR, 'public', 'heroes');

const THUMB_SIZE = 180;
const PADDING = 10;
const INNER_SIZE = THUMB_SIZE - PADDING * 2;
const GRID_COLS = 4;
const GRID_ROWS = 4;
const QUALITY = 82;
const ALPHA_QUALITY = 90;

function collectTargets() {
  const targets = [];
  const entries = readdirSync(HEROES_SRC_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const heroId = entry.name;
    const heroDir = join(HEROES_SRC_DIR, heroId);
    const frontPath = join(heroDir, 'front.webp');
    const idlePath = join(heroDir, 'idle.webp');

    if (existsSync(frontPath)) {
      targets.push({ src: frontPath, out: join(THUMBS_OUT_DIR, `${heroId}.webp`), kind: 'front' });
    } else if (existsSync(idlePath)) {
      targets.push({ src: idlePath, out: join(THUMBS_OUT_DIR, `${heroId}.webp`), kind: 'idle' });
    }

    const subEntries = readdirSync(heroDir, { withFileTypes: true })
      .filter((sub) => sub.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const sub of subEntries) {
      const evoIdlePath = join(heroDir, sub.name, 'idle.webp');
      if (existsSync(evoIdlePath)) {
        targets.push({
          src: evoIdlePath,
          out: join(THUMBS_OUT_DIR, heroId, `${sub.name}.webp`),
          kind: `evo:${sub.name}`,
        });
      }
    }
  }

  return targets;
}

async function extractFirstFrame(src, out) {
  const meta = await sharp(src).metadata();
  if (!meta.width || !meta.height) {
    throw new Error(`Cannot read dimensions for ${src}`);
  }
  const frameW = Math.floor(meta.width / GRID_COLS);
  const frameH = Math.floor(meta.height / GRID_ROWS);

  mkdirSync(dirname(out), { recursive: true });

  // Двухшаговая обработка: sharp не применяет trim корректно после extract в одном пайплайне.
  const frameBuf = await sharp(src)
    .extract({ left: 0, top: 0, width: frameW, height: frameH })
    .png()
    .toBuffer();

  const trimmedBuf = await sharp(frameBuf)
    .trim({ threshold: 10 })
    .toBuffer();

  await sharp(trimmedBuf)
    .resize(INNER_SIZE, INNER_SIZE, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: 'lanczos3',
    })
    .extend({
      top: PADDING,
      bottom: PADDING,
      left: PADDING,
      right: PADDING,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: QUALITY, alphaQuality: ALPHA_QUALITY, effort: 5 })
    .toFile(out);

  return statSync(out).size;
}

async function main() {
  if (!existsSync(HEROES_SRC_DIR)) {
    throw new Error(`Source directory not found: ${HEROES_SRC_DIR}`);
  }

  rmSync(THUMBS_OUT_DIR, { recursive: true, force: true });
  mkdirSync(THUMBS_OUT_DIR, { recursive: true });

  const targets = collectTargets();
  if (!targets.length) {
    throw new Error('No hero sprites found.');
  }

  let totalBytes = 0;
  let frontCount = 0;
  let idleCount = 0;
  let evoCount = 0;

  for (const target of targets) {
    const size = await extractFirstFrame(target.src, target.out);
    totalBytes += size;
    if (target.kind === 'front') frontCount += 1;
    else if (target.kind === 'idle') idleCount += 1;
    else evoCount += 1;
  }

  const totalKb = totalBytes / 1024;
  console.log(
    `Generated ${targets.length} thumbnails (${frontCount} front, ${idleCount} idle, ${evoCount} evolutions) -> ${relative(REPO_ROOT, THUMBS_OUT_DIR).replace(/\\/g, '/')}`,
  );
  console.log(`Total size: ${totalKb.toFixed(1)} KB (${(totalBytes / (1024 * 1024)).toFixed(2)} MB)`);
  if (totalBytes > 1024 * 1024) {
    console.warn('Warning: total thumbnail size exceeds 1 MB.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
