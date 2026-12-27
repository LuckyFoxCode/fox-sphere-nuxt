// Кроссплатформенный сборщик `.zip` для Twitch Extension (гарантирует `/` в путях даже на Windows,
// в отличие от PowerShell `Compress-Archive`, который пишет `\` и даёт 404 на Linux-серверах Twitch).
// Также прогоняет автоматические проверки чек-листа перед отправкой на Twitch Review.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const DIST_DIR = new URL('../dist/', import.meta.url);
const OUT_FILE = new URL('../fox-sphere-extension.zip', import.meta.url);

const ALLOWED_EXTERNAL_SCRIPT = 'https://extension-files.twitch.tv/helper/v1/twitch-ext.min.js';
const MAX_ZIP_BYTES = 3 * 1024 * 1024;
const FORBIDDEN_HOST_RE =
  /https?:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com)/i;

// Таблица CRC-32 (IEEE 802.3)
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function collectFiles(dir, base = dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      entries.push(...collectFiles(full, base));
    } else {
      const rel = relative(base, full).replace(/\\/g, '/');
      entries.push({ full, name: rel });
    }
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name));
}

function runReviewChecks(files) {
  const errors = [];
  const warnings = [];
  let thumbCount = 0;

  for (const file of files) {
    if (file.name.startsWith('heroes/') && file.name.endsWith('.webp')) {
      thumbCount += 1;
      continue;
    }
    if (!/\.(html|js|css)$/i.test(file.name)) continue;

    const text = readFileSync(file.full, 'utf8');

    if (FORBIDDEN_HOST_RE.test(text)) {
      errors.push(`${file.name}: contains forbidden external CDN URL`);
    }

    if (file.name.endsWith('.html')) {
      const scripts = [...text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
      for (const [, attrs = '', body = ''] of scripts) {
        if (body.trim().length > 0) {
          errors.push(`${file.name}: contains inline <script> block`);
        }
        const srcMatch = attrs.match(/\bsrc=["']([^"']+)["']/i);
        if (srcMatch && /^https?:\/\//i.test(srcMatch[1]) && srcMatch[1] !== ALLOWED_EXTERNAL_SCRIPT) {
          errors.push(`${file.name}: external script not allowed (${srcMatch[1]})`);
        }
      }
    }

    if (file.name.endsWith('.js')) {
      if (/\beval\s*\(/.test(text)) {
        errors.push(`${file.name}: contains eval()`);
      }
      if (/\bnew\s+Function\s*\(/.test(text)) {
        errors.push(`${file.name}: contains new Function()`);
      }
      if (text.includes('DEV MOCK') || text.includes('__dev_live_token')) {
        errors.push(`${file.name}: contains dev-only string`);
      }
    }
  }

  if (thumbCount === 0) {
    warnings.push('No hero thumbnails found under heroes/*.webp (run `pnpm --filter extension thumbs`).');
  }

  return { errors, warnings, thumbCount };
}

function buildZip(files) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const raw = readFileSync(file.full);
    const compressed = deflateRawSync(raw);
    const crc = crc32(raw);

    // Local file header (30 bytes + name)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra len

    localChunks.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + name)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(0, 12); // mod time
    centralHeader.writeUInt16LE(0, 14); // mod date
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk number
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralSize = centralChunks.reduce((sum, b) => sum + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, end]);
}

const distPath = new URL(DIST_DIR).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const outPath = new URL(OUT_FILE).pathname.replace(/^\/([A-Za-z]:)/, '$1');

if (!existsSync(distPath)) {
  console.error(`dist directory not found: ${distPath}. Run \`pnpm --filter extension build\` first.`);
  process.exit(1);
}

const files = collectFiles(distPath);
const { errors, warnings, thumbCount } = runReviewChecks(files);

if (warnings.length) {
  for (const w of warnings) console.warn(`WARN: ${w}`);
}

if (errors.length) {
  for (const e of errors) console.error(`ERROR: ${e}`);
  process.exit(1);
}

const zip = buildZip(files);
writeFileSync(outPath, zip);

console.log(
  `Packed ${files.length} files (${thumbCount} hero thumbs) into ${outPath} (${(zip.length / 1024).toFixed(1)} KB / ${(zip.length / (1024 * 1024)).toFixed(2)} MB)`,
);
if (zip.length > MAX_ZIP_BYTES) {
  console.warn(`WARN: archive exceeds recommended 3 MB limit.`);
}
console.log('Review checks passed: no inline scripts, no external CDNs, no eval/Function, no dev mock.');
