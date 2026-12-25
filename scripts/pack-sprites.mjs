import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const CELL_SIZE = 480;
const DEFAULT_FOOT_Y = 390; // matches existing heroes (~90px bottom pad inside 480px cell)
const DEFAULT_TARGET_HEIGHT = 294; // matches assassin idle height inside 480px cell
const DEFAULT_QUALITY = 72;
const ALPHA_THRESHOLD = 20;

// Exact layouts from shared/combat.ts
const ANIMS = [
  { out: 'idle', folders: ['Idle', 'Left - Idle'], frames: 16, cols: 4, rows: 4 },
  { out: 'walking', folders: ['Walking', 'Left - Walking'], frames: 20, cols: 4, rows: 5 },
  { out: 'running', folders: ['Running', 'Left - Running'], frames: 12, cols: 4, rows: 3 },
  { out: 'attacking', folders: ['Slashing', 'Shooting', 'Attacking', 'Left - Attacking'], frames: 10, cols: 5, rows: 2 },
  { out: 'hurt', folders: ['Hurt', 'Left - Hurt'], frames: 10, cols: 5, rows: 2 },
  { out: 'dying', folders: ['Dying', 'Left - Dying'], frames: 10, cols: 5, rows: 2 },
];

function parseArgs(argv) {
  const positional = [];
  const opts = {
    flip: false,
    footY: DEFAULT_FOOT_Y,
    targetHeight: DEFAULT_TARGET_HEIGHT,
    scale: null,
    quality: DEFAULT_QUALITY,
    native: false,
    lossless: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--flip') {
      opts.flip = true;
    } else if (arg === '--native') {
      opts.native = true;
    } else if (arg === '--lossless') {
      opts.lossless = true;
    } else if (arg === '--foot-y') {
      opts.footY = Number(argv[++i]);
    } else if (arg === '--target-height') {
      opts.targetHeight = Number(argv[++i]);
    } else if (arg === '--scale') {
      opts.scale = Number(argv[++i]);
    } else if (arg === '--quality') {
      opts.quality = Number(argv[++i]);
    } else if (!arg.startsWith('--')) {
      positional.push(arg);
    } else {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }

  if (positional.length < 2) {
    console.error(
      'Usage: node scripts/pack-sprites.mjs <inputDir> <outputDir> [--flip] [--scale <num>] [--target-height <px>] [--foot-y <px>] [--quality <1-100>] [--lossless]',
    );
    process.exit(1);
  }

  return { inputDir: path.resolve(positional[0]), outputDir: path.resolve(positional[1]), opts };
}

async function findFolder(baseDir, candidates) {
  for (const name of candidates) {
    const full = path.join(baseDir, name);
    try {
      const stat = await fs.stat(full);
      if (stat.isDirectory()) return full;
    } catch {
      // try next
    }
  }
  return null;
}

async function listPngs(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.png'))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .map((name) => path.join(dir, name));
}

function sampleIndices(sourceCount, targetCount) {
  if (sourceCount === 0) return [];
  if (targetCount === 1) return [0];
  if (sourceCount === targetCount) return Array.from({ length: targetCount }, (_, i) => i);
  return Array.from({ length: targetCount }, (_, i) =>
    Math.round((i * (sourceCount - 1)) / (targetCount - 1)),
  );
}

async function measureBounds(filePath) {
  const { data, info } = await sharp(filePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * channels;
    for (let x = 0; x < width; x++) {
      if (data[rowOffset + x * channels + 3] > ALPHA_THRESHOLD) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < 0 || maxY < 0) {
    return { width, height, minX: 0, minY: 0, maxX: width - 1, maxY: height - 1 };
  }
  return { width, height, minX, minY, maxX, maxY };
}

async function transformFrameToCell(filePath, { scale, flip, offsetX, offsetY }) {
  const meta = await sharp(filePath).metadata();
  const scaledW = Math.max(1, Math.round(meta.width * scale));
  const scaledH = Math.max(1, Math.round(meta.height * scale));

  let img = sharp(filePath).ensureAlpha();
  if (flip) img = img.flop();
  img = img.resize(scaledW, scaledH, { fit: 'fill', kernel: 'lanczos3' });

  const buf = await img.toBuffer();

  // Compute the intersection rectangle between the placed frame and [0..CELL_SIZE, 0..CELL_SIZE]
  const srcLeft = Math.max(0, -offsetX);
  const srcTop = Math.max(0, -offsetY);
  const dstLeft = Math.max(0, offsetX);
  const dstTop = Math.max(0, offsetY);
  const copyW = Math.min(scaledW - srcLeft, CELL_SIZE - dstLeft);
  const copyH = Math.min(scaledH - srcTop, CELL_SIZE - dstTop);

  if (copyW <= 0 || copyH <= 0) {
    return sharp({
      create: { width: CELL_SIZE, height: CELL_SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .png()
      .toBuffer();
  }

  const cropped = await sharp(buf)
    .extract({ left: srcLeft, top: srcTop, width: copyW, height: copyH })
    .toBuffer();

  return sharp({
    create: { width: CELL_SIZE, height: CELL_SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: cropped, left: dstLeft, top: dstTop }])
    .png()
    .toBuffer();
}

async function main() {
  const { inputDir, outputDir, opts } = parseArgs(process.argv.slice(2));
  await fs.mkdir(outputDir, { recursive: true });

  // Measure Idle frame 0 to compute shared scale & anchor so all animations stay aligned
  const idleDir = await findFolder(inputDir, ANIMS[0].folders);
  if (!idleDir) throw new Error(`Missing Idle folder in ${inputDir}`);
  const idleFiles = await listPngs(idleDir);
  if (idleFiles.length === 0) throw new Error(`No PNG files found in ${idleDir}`);

  const bounds = await measureBounds(idleFiles[0]);
  const charHeight = bounds.maxY - bounds.minY + 1;
  const isNative = opts.native || (bounds.width === CELL_SIZE && bounds.height === CELL_SIZE);
  const scale = isNative ? 1 : (opts.scale ?? opts.targetHeight / charHeight);

  const anchorCenterX = (bounds.minX + bounds.maxX + 1) / 2;
  const flippedCenterX = opts.flip ? bounds.width - anchorCenterX : anchorCenterX;
  const offsetX = isNative ? 0 : Math.round(CELL_SIZE / 2 - flippedCenterX * scale);
  const offsetY = isNative ? 0 : Math.round(opts.footY - (bounds.maxY + 1) * scale);

  console.log(
    `Input: ${path.relative(process.cwd(), inputDir)} -> ${path.relative(process.cwd(), outputDir)}`,
  );
  console.log(
    `Reference Idle[0]: ${bounds.width}x${bounds.height}, bbox=[${bounds.minX},${bounds.minY}..${bounds.maxX},${bounds.maxY}], charH=${charHeight}px -> ${isNative ? 'NATIVE 1:1' : `scale=${scale.toFixed(4)}`}, flip=${opts.flip}, offset=(${offsetX},${offsetY})`,
  );

  for (const anim of ANIMS) {
    const dir = await findFolder(inputDir, anim.folders);
    if (!dir) {
      throw new Error(`Missing folder for "${anim.out}" (tried: ${anim.folders.join(', ')}) in ${inputDir}`);
    }
    const pngs = await listPngs(dir);
    if (pngs.length === 0) throw new Error(`No PNG files in ${dir}`);

    const indices = sampleIndices(pngs.length, anim.frames);
    const cellBuffers = await Promise.all(
      indices.map((idx) =>
        transformFrameToCell(pngs[idx], { scale, flip: opts.flip, offsetX, offsetY }),
      ),
    );

    const sheetW = anim.cols * CELL_SIZE;
    const sheetH = anim.rows * CELL_SIZE;
    const composites = cellBuffers.map((input, i) => ({
      input,
      left: (i % anim.cols) * CELL_SIZE,
      top: Math.floor(i / anim.cols) * CELL_SIZE,
    }));

    const outPath = path.join(outputDir, `${anim.out}.webp`);
    const webpOpts = opts.lossless
      ? { lossless: true, effort: 4 }
      : { quality: opts.quality, alphaQuality: 85, effort: 5 };

    await sharp({
      create: { width: sheetW, height: sheetH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .composite(composites)
      .webp(webpOpts)
      .toFile(outPath);

    const stat = await fs.stat(outPath);
    console.log(
      `  ${anim.out.padEnd(10)} ${pngs.length} -> ${anim.frames} frames (${anim.cols}x${anim.rows}, ${sheetW}x${sheetH}) ${(stat.size / 1024).toFixed(1)} KB`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
