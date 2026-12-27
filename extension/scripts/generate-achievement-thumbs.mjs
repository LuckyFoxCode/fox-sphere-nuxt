// Генератор компактных миниатюр растровых ачивок (128x128 WebP) для Twitch Extension.
// Берёт исходники из `public/assets/achievements/{pivo,watch-streak}/*.webp` (~3 МБ) и сжимает их для `.zip`.
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const EXT_DIR = resolve(SCRIPT_DIR, '..');
const REPO_ROOT = resolve(EXT_DIR, '..');
const SRC_ROOT = join(REPO_ROOT, 'public', 'assets', 'achievements');
const OUT_ROOT = join(EXT_DIR, 'public', 'achievements');

const FOLDERS = ['pivo', 'watch-streak'];
const ICON_SIZE = 128;
const QUALITY = 84;
const ALPHA_QUALITY = 92;

async function convertFile(src, out) {
  await sharp(src)
    .resize(ICON_SIZE, ICON_SIZE, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: 'lanczos3',
    })
    .webp({ quality: QUALITY, alphaQuality: ALPHA_QUALITY, effort: 5 })
    .toFile(out);

  return statSync(out).size;
}

async function main() {
  rmSync(OUT_ROOT, { recursive: true, force: true });
  mkdirSync(OUT_ROOT, { recursive: true });

  let count = 0;
  let totalBytes = 0;

  for (const folder of FOLDERS) {
    const srcDir = join(SRC_ROOT, folder);
    if (!existsSync(srcDir)) {
      throw new Error(`Missing achievement assets folder: ${srcDir}`);
    }
    const outDir = join(OUT_ROOT, folder);
    mkdirSync(outDir, { recursive: true });

    const files = readdirSync(srcDir)
      .filter((name) => name.endsWith('.webp'))
      .sort();

    for (const file of files) {
      totalBytes += await convertFile(join(srcDir, file), join(outDir, file));
      count += 1;
    }
  }

  console.log(
    `Generated ${count} achievement thumbs -> ${relative(REPO_ROOT, OUT_ROOT).replace(/\\/g, '/')} (${(totalBytes / 1024).toFixed(1)} KB total)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
