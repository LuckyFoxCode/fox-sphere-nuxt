// Общая отрисовка сезонной земли (4 времени года): задний слой рисуется в DOM за деревом/ёлкой
// (WorldBackFloor.vue), а передний динамический слой — в Phaser поверх героев и основания дерева (WorldFloor.ts).
import type { DayWeights, WorldSeason } from '#shared/world';
import { OVERLAY_BASE_WIDTH } from '~/utils/overlayScale';

export const BACK_HEIGHT = 76;
export const FRONT_HEIGHT = 44;
export const SAMPLE_STEP = 12;
export const SAMPLE_COUNT = Math.floor(OVERLAY_BASE_WIDTH / SAMPLE_STEP) + 1;

// Костёр в WorldCampfire.vue стоит по центру внизу (ширина 120 px)
export const CAMPFIRE_CENTER_X = OVERLAY_BASE_WIDTH / 2;
export const CAMPFIRE_CLEAR_RADIUS = 72;

export type MaterialPhysics = {
  maxDepth: number;
  pressRate: number;
  recoverRate: number;
};

export type SeasonPalette = {
  backStops: [string, string, string];
  frontStops: [string, string, string];
  rimColor: string;
  rimAlphaFull: number;
  rimAlphaLight: number;
  bladeColors: readonly string[];
  accentColors: readonly string[];
  physics: MaterialPhysics;
};

export const FLOOR_PALETTES: Record<WorldSeason, SeasonPalette> = {
  winter: {
    backStops: ['#eef5fb', '#d5e2ee', '#a9bfd2'],
    frontStops: ['rgba(242, 248, 254, 0.94)', 'rgba(212, 226, 240, 0.97)', 'rgba(176, 196, 214, 0.99)'],
    rimColor: 'rgba(255, 255, 255, 0.84)',
    rimAlphaFull: 0.78,
    rimAlphaLight: 0.58,
    bladeColors: [],
    accentColors: ['rgba(255, 255, 255, 0.74)'],
    physics: { maxDepth: 12, pressRate: 0.0085, recoverRate: 0.00032 },
  },
  spring: {
    backStops: ['#245944', '#163b2d', '#0c221a'],
    frontStops: ['rgba(36, 90, 68, 0.95)', 'rgba(22, 58, 44, 0.98)', 'rgba(12, 34, 26, 0.99)'],
    rimColor: 'rgba(92, 168, 130, 0.42)',
    rimAlphaFull: 0.44,
    rimAlphaLight: 0.32,
    bladeColors: ['#2e6f54', '#3b8766', '#1e4d3a', '#4a9875'],
    accentColors: ['#fbe6ea', '#f4c8d4', '#fff2f4', '#e8c47a'],
    physics: { maxDepth: 6, pressRate: 0.014, recoverRate: 0.0011 },
  },
  summer: {
    backStops: ['#205238', '#143825', '#0b2115'],
    frontStops: ['rgba(32, 82, 54, 0.95)', 'rgba(20, 56, 36, 0.98)', 'rgba(11, 32, 20, 0.99)'],
    rimColor: 'rgba(96, 166, 112, 0.4)',
    rimAlphaFull: 0.42,
    rimAlphaLight: 0.3,
    bladeColors: ['#296643', '#367d52', '#1b472e', '#459160'],
    accentColors: ['#f2dfb6', '#e6b566', '#9cc4e4', '#ffffff'],
    physics: { maxDepth: 6, pressRate: 0.014, recoverRate: 0.0012 },
  },
  autumn: {
    backStops: ['#6e4422', '#472a15', '#24140b'],
    frontStops: ['rgba(108, 66, 32, 0.95)', 'rgba(68, 40, 20, 0.98)', 'rgba(34, 19, 10, 0.99)'],
    rimColor: 'rgba(218, 162, 86, 0.45)',
    rimAlphaFull: 0.46,
    rimAlphaLight: 0.34,
    bladeColors: ['#c87436', '#d99a4a', '#9e4424', '#e3b868', '#7d341c'],
    accentColors: ['#e0b265', '#c87436', '#a84426', '#f0cf8e'],
    physics: { maxDepth: 8, pressRate: 0.01, recoverRate: 0.00055 },
  },
};

export type GrassBlade = {
  x: number;
  bladeH: number;
  lean: number;
  color: string;
  width: number;
};

export type AutumnLeaf = {
  x: number;
  nearTop: boolean;
  topOffset: number;
  depthFrac: number;
  rx: number;
  ry: number;
  rot: number;
  color: string;
};

const makeRng = (initial: number) => {
  let seed = initial;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
};

// Профиль высоты: у снега мягкие сугробы, у травы/осени более ровная полянка
export const groundHeightAt = (
  season: WorldSeason,
  x: number,
  base: number,
  amp: number,
  phaseShift: number,
): number => {
  const t = x / OVERLAY_BASE_WIDTH;
  if (season === 'winter') {
    const edgeBoost = Math.pow(Math.abs(t - 0.5) * 2, 1.8) * (amp * 0.42);
    const wave =
      Math.sin(t * Math.PI * 5 + phaseShift) * (amp * 0.4) +
      Math.cos(t * Math.PI * 11 + phaseShift * 1.7) * (amp * 0.22) +
      Math.sin(t * Math.PI * 19 + phaseShift * 0.6) * (amp * 0.1);
    return Math.max(4, base + edgeBoost + wave);
  }

  const gentleWave =
    Math.sin(t * Math.PI * 3.5 + phaseShift) * (amp * 0.26) +
    Math.cos(t * Math.PI * 9 + phaseShift * 1.3) * (amp * 0.14);
  return Math.max(4, base * 0.78 + gentleWave);
};

// Проталина / расчищенная полянка вокруг костра: 0 в центре под дровами, 1 за пределами радиуса
export const campfireClearFactor = (x: number): number => {
  const dist = Math.abs(x - CAMPFIRE_CENTER_X);
  if (dist >= CAMPFIRE_CLEAR_RADIUS) return 1;
  const inner = 36;
  if (dist <= inner) return 0;
  const t = (dist - inner) / (CAMPFIRE_CLEAR_RADIUS - inner);
  return t * t * (3 - 2 * t);
};

export const generateGrassBlades = (
  baseHeightAt: (x: number) => number,
  colors: readonly string[],
  full: boolean,
  seed: number,
  isFront: boolean,
): GrassBlade[] => {
  const next = makeRng(seed);
  const step = full ? (isFront ? 6 : 5) : isFront ? 10 : 9;
  const result: GrassBlade[] = [];

  for (let x = 2; x < OVERLAY_BASE_WIDTH - 2; x += step) {
    const baseH = baseHeightAt(x);
    if (baseH < 4) continue;
    const jitterX = x + (next() - 0.5) * step * 0.7;
    const blades = full ? 2 + Math.floor(next() * 2) : 1 + Math.floor(next() * 2);
    for (let b = 0; b < blades; b++) {
      result.push({
        x: jitterX,
        bladeH: (isFront ? 6 : 9) + next() * (full ? (isFront ? 7 : 11) : isFront ? 4 : 6),
        lean: (next() - 0.5) * 9,
        color: colors[Math.floor(next() * colors.length)]!,
        width: isFront ? 1.4 + next() * 0.8 : 1.5 + next() * 1.1,
      });
    }
  }
  return result;
};

export const drawGrassBlades = (
  ctx: CanvasRenderingContext2D,
  canvasHeight: number,
  heightAt: (x: number) => number,
  blades: readonly GrassBlade[],
) => {
  ctx.lineCap = 'round';
  for (const blade of blades) {
    const h = heightAt(blade.x);
    if (h < 1) continue;
    const groundY = canvasHeight - h + 3;
    ctx.beginPath();
    ctx.moveTo(blade.x, groundY);
    ctx.quadraticCurveTo(
      blade.x + blade.lean * 0.35,
      groundY - blade.bladeH * 0.55,
      blade.x + blade.lean,
      groundY - blade.bladeH,
    );
    ctx.strokeStyle = blade.color;
    ctx.lineWidth = blade.width;
    ctx.stroke();
  }
};

export const generateAutumnLeaves = (
  baseHeightAt: (x: number) => number,
  colors: readonly string[],
  full: boolean,
  seed: number,
  isFront: boolean,
): AutumnLeaf[] => {
  const next = makeRng(seed);
  const count = full ? (isFront ? 140 : 190) : isFront ? 70 : 100;
  const result: AutumnLeaf[] = [];

  for (let i = 0; i < count; i++) {
    const x = next() * OVERLAY_BASE_WIDTH;
    const h = baseHeightAt(x);
    if (h < 4) continue;
    result.push({
      x,
      nearTop: next() < 0.65,
      topOffset: (next() - 0.4) * 6,
      depthFrac: next(),
      rx: (isFront ? 3.2 : 3.8) + next() * 3.4,
      ry: 1.6 + next() * 1.5,
      rot: (next() - 0.5) * 1.6,
      color: colors[Math.floor(next() * colors.length)]!,
    });
  }
  return result;
};

export const drawAutumnLeafList = (
  ctx: CanvasRenderingContext2D,
  canvasHeight: number,
  heightAt: (x: number) => number,
  leaves: readonly AutumnLeaf[],
) => {
  for (const leaf of leaves) {
    const h = heightAt(leaf.x);
    if (h < 1) continue;
    const y = leaf.nearTop
      ? canvasHeight - h + leaf.topOffset
      : canvasHeight - 3 - leaf.depthFrac * Math.max(2, h - 5);
    ctx.save();
    ctx.translate(leaf.x, y);
    ctx.rotate(leaf.rot);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.moveTo(-leaf.rx, 0);
    ctx.quadraticCurveTo(0, -leaf.ry * 1.35, leaf.rx, 0);
    ctx.quadraticCurveTo(0, leaf.ry * 1.35, -leaf.rx, 0);
    ctx.fill();
    ctx.restore();
  }
};

export const drawBackGroundCanvas = (season: WorldSeason, full: boolean): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = OVERLAY_BASE_WIDTH;
  canvas.height = BACK_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const palette = FLOOR_PALETTES[season];
  const base = full ? 25 : 18;
  const amp = full ? 12 : 8;
  const heightAt = (x: number) => groundHeightAt(season, x, base, amp, 0.4) * campfireClearFactor(x);

  const buildPath = (yShift: number) => {
    ctx.beginPath();
    ctx.moveTo(0, BACK_HEIGHT);
    for (let x = 0; x <= OVERLAY_BASE_WIDTH; x += SAMPLE_STEP) {
      ctx.lineTo(x, BACK_HEIGHT - heightAt(x) + yShift);
    }
    ctx.lineTo(OVERLAY_BASE_WIDTH, BACK_HEIGHT);
    ctx.closePath();
  };

  // Мягкая тёмная подложка под верхним контуром для контраста на светлых играх
  ctx.save();
  buildPath(-1.5);
  ctx.fillStyle = 'rgba(10, 16, 26, 0.3)';
  ctx.fill();
  ctx.restore();

  // Основное тело полосы земли (сплошное на всю ширину)
  buildPath(0);
  const bodyGrad = ctx.createLinearGradient(0, BACK_HEIGHT - (base + amp * 1.4), 0, BACK_HEIGHT);
  bodyGrad.addColorStop(0, palette.backStops[0]);
  bodyGrad.addColorStop(0.45, palette.backStops[1]);
  bodyGrad.addColorStop(1, palette.backStops[2]);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  if (season === 'winter') {
    ctx.beginPath();
    let penDown = false;
    for (let x = 0; x <= OVERLAY_BASE_WIDTH; x += SAMPLE_STEP) {
      const h = heightAt(x);
      if (h < 2) {
        penDown = false;
        continue;
      }
      if (!penDown) {
        ctx.moveTo(x, BACK_HEIGHT - h + 1);
        penDown = true;
      } else {
        ctx.lineTo(x, BACK_HEIGHT - h + 1);
      }
    }
    ctx.strokeStyle = palette.rimColor;
    ctx.lineWidth = full ? 2 : 1.5;
    ctx.stroke();

    if (full) {
      const next = makeRng(42);
      ctx.fillStyle = palette.accentColors[0]!;
      for (let i = 0; i < 42; i++) {
        const x = next() * OVERLAY_BASE_WIDTH;
        const maxH = heightAt(x) - 5;
        if (maxH <= 4) continue;
        const y = BACK_HEIGHT - 3 - next() * (maxH - 3);
        ctx.beginPath();
        ctx.arc(x, y, 0.8 + next() * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (season === 'spring' || season === 'summer') {
    const blades = generateGrassBlades(heightAt, palette.bladeColors, full, season === 'spring' ? 101 : 202, false);
    drawGrassBlades(ctx, BACK_HEIGHT, heightAt, blades);

    const next = makeRng(season === 'spring' ? 57 : 73);
    const flowerCount = full ? 46 : 18;
    for (let i = 0; i < flowerCount; i++) {
      const x = next() * OVERLAY_BASE_WIDTH;
      const h = heightAt(x);
      if (h < 7) continue;
      const y = BACK_HEIGHT - h - next() * 5 + 3;
      const color = palette.accentColors[i % palette.accentColors.length]!;
      ctx.fillStyle = color;
      const pr = full ? 1.7 : 1.4;
      ctx.beginPath();
      ctx.arc(x - pr * 0.7, y, pr, 0, Math.PI * 2);
      ctx.arc(x + pr * 0.7, y, pr, 0, Math.PI * 2);
      ctx.arc(x, y - pr * 0.7, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e6b566';
      ctx.beginPath();
      ctx.arc(x, y, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const leaves = generateAutumnLeaves(heightAt, palette.bladeColors, full, 303, false);
    drawAutumnLeafList(ctx, BACK_HEIGHT, heightAt, leaves);
  }

  // Тёплый отблеск от костра по краям поляны (обрезан по контуру земли)
  const warmGrad = ctx.createRadialGradient(
    CAMPFIRE_CENTER_X,
    BACK_HEIGHT - 4,
    24,
    CAMPFIRE_CENTER_X,
    BACK_HEIGHT - 4,
    CAMPFIRE_CLEAR_RADIUS * 1.85,
  );
  warmGrad.addColorStop(0, 'rgba(232, 164, 84, 0.34)');
  warmGrad.addColorStop(0.5, 'rgba(232, 164, 84, 0.12)');
  warmGrad.addColorStop(1, 'rgba(232, 164, 84, 0)');
  ctx.save();
  buildPath(0);
  ctx.clip();
  ctx.fillStyle = warmGrad;
  ctx.fillRect(CAMPFIRE_CENTER_X - 160, 0, 320, BACK_HEIGHT);
  ctx.restore();

  return canvas;
};

// Мягкое эллиптическое пятно света от костра: градиент затухает в 0 ДО границ холста
export const drawFirePoolCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 120;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.save();
  ctx.translate(210, 108);
  ctx.scale(1, 0.38);
  const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 200);
  grad.addColorStop(0, 'rgba(242, 180, 96, 0.48)');
  grad.addColorStop(0.42, 'rgba(218, 128, 56, 0.18)');
  grad.addColorStop(0.75, 'rgba(200, 106, 42, 0.05)');
  grad.addColorStop(1, 'rgba(200, 106, 42, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return canvas;
};

export const computeDayTintRgb = (season: WorldSeason, weights: DayWeights): [number, number, number] => {
  const isSnow = season === 'winter';
  const morning = isSnow ? [246, 250, 255] : [240, 248, 255];
  const day = [255, 255, 255];
  const sunset = isSnow ? [252, 238, 232] : [255, 232, 212];
  const night = isSnow ? [204, 218, 238] : [184, 202, 226];

  return [
    Math.round(morning[0]! * weights.morning + day[0]! * weights.day + sunset[0]! * weights.sunset + night[0]! * weights.night),
    Math.round(morning[1]! * weights.morning + day[1]! * weights.day + sunset[1]! * weights.sunset + night[1]! * weights.night),
    Math.round(morning[2]! * weights.morning + day[2]! * weights.day + sunset[2]! * weights.sunset + night[2]! * weights.night),
  ];
};

export const computeDayTintHex = (season: WorldSeason, weights: DayWeights): number => {
  const [r, g, b] = computeDayTintRgb(season, weights);
  return ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
};
