import type Phaser from 'phaser';
import { getCampfireLevel, getNightFactor, type DayWeights, type ResolvedWorld, type WorldSeason } from '#shared/world';
import type { SeasonIntensity } from '#shared/seasons';
import { OVERLAY_BASE_HEIGHT, OVERLAY_BASE_WIDTH } from '~/utils/overlayScale';

// Слои глубины (Z-порядок) на полосе героев:
// 0  — задний слой земли (за героями, с проталиной/поляной вокруг костра и окном под дерево)
// 10 — сами спрайты героев (HeroAgent)
// 20 — передний слой земли (прикрывает ступни и в полной теме мягко проминается под шагами)
// 21 — тёплый отблеск костра на земле вечером и ночью
export const HERO_SPRITE_DEPTH = 10;
const FLOOR_BACK_DEPTH = 0;
const FLOOR_FRONT_DEPTH = 20;
const FIRE_POOL_DEPTH = 21;

const TEX_BACK = 'world-floor-back';
const TEX_FRONT = 'world-floor-front';
const TEX_FIRE_POOL = 'world-floor-fire-pool';

const BACK_HEIGHT = 68;
const FRONT_HEIGHT = 38;
const SAMPLE_STEP = 12;
const SAMPLE_COUNT = Math.floor(OVERLAY_BASE_WIDTH / SAMPLE_STEP) + 1;

// Костёр в WorldCampfire.vue стоит по центру внизу (ширина 120 px)
const CAMPFIRE_CENTER_X = OVERLAY_BASE_WIDTH / 2;
const CAMPFIRE_CLEAR_RADIUS = 72;

// Дерево (WorldTree / новогодняя ёлка) стоит справа внизу (right-2, ширина 176 px -> центр x = 1824):
// прозрачное окно в заднем слое земли, чтобы дерево сидело МЕЖДУ задним и передним слоями
const TREE_WINDOW_LEFT_X = 1756;
const TREE_WINDOW_RIGHT_X = 1894;

const DENT_RADIUS_PX = 34;
const FRONT_REDRAW_INTERVAL_MS = 33; // ~30 Гц — плавно и легко для OBS

type MaterialPhysics = {
  maxDepth: number;
  pressRate: number;
  recoverRate: number;
};

type SeasonPalette = {
  backStops: [string, string, string];
  frontStops: [string, string, string];
  rimColor: string;
  rimAlphaFull: number;
  rimAlphaLight: number;
  speckColors: readonly string[];
  physics: MaterialPhysics;
};

const PALETTES: Record<WorldSeason, SeasonPalette> = {
  winter: {
    backStops: ['#eef5fb', '#d5e2ee', '#a9bfd2'],
    frontStops: ['rgba(242, 248, 254, 0.94)', 'rgba(212, 226, 240, 0.97)', 'rgba(176, 196, 214, 0.99)'],
    rimColor: 'rgba(255, 255, 255, 0.82)',
    rimAlphaFull: 0.78,
    rimAlphaLight: 0.58,
    speckColors: ['rgba(255, 255, 255, 0.72)'],
    physics: { maxDepth: 12, pressRate: 0.0085, recoverRate: 0.00032 },
  },
  spring: {
    backStops: ['#2f7056', '#1b4737', '#0e2820'],
    frontStops: ['rgba(46, 108, 82, 0.94)', 'rgba(26, 68, 52, 0.97)', 'rgba(14, 38, 30, 0.99)'],
    rimColor: 'rgba(126, 196, 160, 0.55)',
    rimAlphaFull: 0.55,
    rimAlphaLight: 0.4,
    speckColors: ['#fbe6ea', '#f4c8d4', '#86c9a5'],
    physics: { maxDepth: 6, pressRate: 0.014, recoverRate: 0.0011 },
  },
  summer: {
    backStops: ['#296344', '#19452e', '#0e291b'],
    frontStops: ['rgba(40, 96, 66, 0.94)', 'rgba(24, 66, 44, 0.97)', 'rgba(13, 38, 25, 0.99)'],
    rimColor: 'rgba(124, 188, 134, 0.52)',
    rimAlphaFull: 0.52,
    rimAlphaLight: 0.38,
    speckColors: ['#f2dfb6', '#e6b566', '#9cc4e4', '#6fb384'],
    physics: { maxDepth: 6, pressRate: 0.014, recoverRate: 0.0012 },
  },
  autumn: {
    backStops: ['#9c6532', '#663d1e', '#2e1b10'],
    frontStops: ['rgba(148, 94, 44, 0.94)', 'rgba(94, 56, 28, 0.97)', 'rgba(46, 26, 15, 0.99)'],
    rimColor: 'rgba(232, 186, 112, 0.62)',
    rimAlphaFull: 0.62,
    rimAlphaLight: 0.45,
    speckColors: ['#e0b265', '#c87436', '#a84426', '#f0cf8e'],
    physics: { maxDepth: 8, pressRate: 0.01, recoverRate: 0.00055 },
  },
};

const groundHeightAt = (x: number, base: number, amp: number, phaseShift: number): number => {
  const t = x / OVERLAY_BASE_WIDTH;
  const edgeBoost = Math.pow(Math.abs(t - 0.5) * 2, 1.8) * (amp * 0.65);
  const wave =
    Math.sin(t * Math.PI * 5 + phaseShift) * (amp * 0.42) +
    Math.cos(t * Math.PI * 11 + phaseShift * 1.7) * (amp * 0.24) +
    Math.sin(t * Math.PI * 19 + phaseShift * 0.6) * (amp * 0.12);
  return Math.max(4, base + edgeBoost + wave);
};

// Проталина / расчищенная поляна вокруг костра: 0 в центре под дровами, 1 за пределами радиуса
const campfireClearFactor = (x: number): number => {
  const dist = Math.abs(x - CAMPFIRE_CENTER_X);
  if (dist >= CAMPFIRE_CLEAR_RADIUS) return 1;
  const inner = 36;
  if (dist <= inner) return 0;
  const t = (dist - inner) / (CAMPFIRE_CLEAR_RADIUS - inner);
  return t * t * (3 - 2 * t);
};

const drawBackCanvas = (season: WorldSeason, full: boolean): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = OVERLAY_BASE_WIDTH;
  canvas.height = BACK_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const palette = PALETTES[season];
  const base = full ? 26 : 18;
  const amp = full ? 14 : 9;
  const heightAt = (x: number) => groundHeightAt(x, base, amp, 0.4) * campfireClearFactor(x);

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
  ctx.fillStyle = 'rgba(10, 16, 26, 0.34)';
  ctx.fill();
  ctx.restore();

  // Основное тело полосы земли
  buildPath(0);
  const bodyGrad = ctx.createLinearGradient(0, BACK_HEIGHT - (base + amp * 1.4), 0, BACK_HEIGHT);
  bodyGrad.addColorStop(0, palette.backStops[0]);
  bodyGrad.addColorStop(0.45, palette.backStops[1]);
  bodyGrad.addColorStop(1, palette.backStops[2]);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Верхний световой контур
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

  // Сезонные детали в полной теме (снежинки-блики / весенние цветочки / полевые цветы / опавшие листья)
  if (full) {
    let seed = season === 'winter' ? 42 : season === 'spring' ? 57 : season === 'summer' ? 73 : 91;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const count = season === 'autumn' ? 56 : 44;
    for (let i = 0; i < count; i++) {
      const x = next() * OVERLAY_BASE_WIDTH;
      const maxH = heightAt(x) - 5;
      if (maxH <= 4) continue;
      const y = BACK_HEIGHT - 3 - next() * (maxH - 3);
      ctx.fillStyle = palette.speckColors[i % palette.speckColors.length]!;
      if (season === 'autumn') {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((next() - 0.5) * 1.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.8 + next() * 2.2, 1.3 + next() * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        const r = season === 'winter' ? 0.8 + next() * 1.1 : 1.1 + next() * 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Тёплый отблеск от костра по краям поляны
  const warmGrad = ctx.createRadialGradient(
    CAMPFIRE_CENTER_X,
    BACK_HEIGHT - 4,
    24,
    CAMPFIRE_CENTER_X,
    BACK_HEIGHT - 4,
    CAMPFIRE_CLEAR_RADIUS * 1.85,
  );
  warmGrad.addColorStop(0, 'rgba(232, 164, 84, 0.36)');
  warmGrad.addColorStop(0.5, 'rgba(232, 164, 84, 0.14)');
  warmGrad.addColorStop(1, 'rgba(232, 164, 84, 0)');
  ctx.save();
  buildPath(0);
  ctx.clip();
  ctx.fillStyle = warmGrad;
  ctx.fillRect(CAMPFIRE_CENTER_X - 160, 0, 320, BACK_HEIGHT);
  ctx.restore();

  // Окно в заднем слое под дерево справа (передний слой остаётся поверх его основания)
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const treeCenterX = (TREE_WINDOW_LEFT_X + TREE_WINDOW_RIGHT_X) / 2;
  const treeHalfW = (TREE_WINDOW_RIGHT_X - TREE_WINDOW_LEFT_X) / 2;
  const treeMask = ctx.createRadialGradient(
    treeCenterX,
    BACK_HEIGHT - 22,
    treeHalfW * 0.58,
    treeCenterX,
    BACK_HEIGHT - 22,
    treeHalfW * 1.08,
  );
  treeMask.addColorStop(0, 'rgba(0, 0, 0, 1)');
  treeMask.addColorStop(0.75, 'rgba(0, 0, 0, 0.92)');
  treeMask.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = treeMask;
  ctx.fillRect(TREE_WINDOW_LEFT_X - 12, 0, TREE_WINDOW_RIGHT_X - TREE_WINDOW_LEFT_X + 24, BACK_HEIGHT - 6);
  ctx.restore();

  return canvas;
};

const drawFirePoolCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 54;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const grad = ctx.createRadialGradient(180, 48, 12, 180, 48, 175);
  grad.addColorStop(0, 'rgba(240, 178, 92, 0.58)');
  grad.addColorStop(0.45, 'rgba(214, 124, 52, 0.24)');
  grad.addColorStop(1, 'rgba(214, 124, 52, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 360, 54);
  return canvas;
};

const computeDayTint = (weights: DayWeights): number => {
  const r = Math.round(238 * weights.morning + 255 * weights.day + 255 * weights.sunset + 158 * weights.night);
  const g = Math.round(246 * weights.morning + 255 * weights.day + 214 * weights.sunset + 176 * weights.night);
  const b = Math.round(255 * weights.morning + 255 * weights.day + 178 * weights.sunset + 214 * weights.night);
  return ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
};

// Сезонная земля в сцене героев: 4 времени года, мягкий свет по фазам суток, тёплое пятно от костра
// и динамическое приминание под шагами героев в полной теме.
export class WorldFloor {
  private season: WorldSeason | null = null;
  private intensity: SeasonIntensity | null = null;
  private backImage: Phaser.GameObjects.Image | null = null;
  private frontImage: Phaser.GameObjects.Image | null = null;
  private firePoolImage: Phaser.GameObjects.Image | null = null;
  private frontTexture: Phaser.Textures.CanvasTexture | null = null;
  private frontCtx: CanvasRenderingContext2D | null = null;
  private frontBaseHeights: Float32Array | null = null;
  private dents: Float32Array | null = null;
  private hasActiveDents = false;
  private redrawCooldownMs = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  get hasDynamicFront(): boolean {
    return this.intensity === 'full' && this.season !== null;
  }

  setWorld(world: ResolvedWorld | null): void {
    if (!world) {
      this.clear();
      this.season = null;
      this.intensity = null;
      return;
    }

    const needsRebuild = world.season !== this.season || world.intensity !== this.intensity;
    if (needsRebuild) {
      this.clear();
      this.season = world.season;
      this.intensity = world.intensity;
      this.build(world.season, world.intensity);
    }

    this.applyLighting(world);
  }

  private build(season: WorldSeason, intensity: SeasonIntensity): void {
    const full = intensity === 'full';
    const alpha = full ? 0.96 : 0.84;

    // 1. Задний статичный слой
    this.scene.textures.addCanvas(TEX_BACK, drawBackCanvas(season, full));
    this.backImage = this.scene.add
      .image(0, OVERLAY_BASE_HEIGHT, TEX_BACK)
      .setOrigin(0, 1)
      .setDepth(FLOOR_BACK_DEPTH)
      .setAlpha(alpha);

    // 2. Передний слой (CanvasTexture для мягкого приминания под ногами в полной теме)
    const frontBase = full ? 15 : 8;
    const frontAmp = full ? 6 : 3.5;
    this.frontBaseHeights = new Float32Array(SAMPLE_COUNT);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = i * SAMPLE_STEP;
      this.frontBaseHeights[i] = groundHeightAt(x, frontBase, frontAmp, 2.2) * campfireClearFactor(x);
    }
    this.dents = full ? new Float32Array(SAMPLE_COUNT) : null;

    const frontCanvas = document.createElement('canvas');
    frontCanvas.width = OVERLAY_BASE_WIDTH;
    frontCanvas.height = FRONT_HEIGHT;
    this.frontCtx = frontCanvas.getContext('2d');
    this.redrawFront(season, full);

    this.frontTexture = this.scene.textures.addCanvas(TEX_FRONT, frontCanvas);
    this.frontImage = this.scene.add
      .image(0, OVERLAY_BASE_HEIGHT, TEX_FRONT)
      .setOrigin(0, 1)
      .setDepth(FLOOR_FRONT_DEPTH)
      .setAlpha(alpha);

    // 3. Тёплый круг света от костра на земле
    this.scene.textures.addCanvas(TEX_FIRE_POOL, drawFirePoolCanvas());
    this.firePoolImage = this.scene.add
      .image(CAMPFIRE_CENTER_X, OVERLAY_BASE_HEIGHT, TEX_FIRE_POOL)
      .setOrigin(0.5, 1)
      .setDepth(FIRE_POOL_DEPTH)
      .setAlpha(0);
  }

  private applyLighting(world: ResolvedWorld): void {
    const tint = computeDayTint(world.weights);
    this.backImage?.setTint(tint);
    this.frontImage?.setTint(tint);

    const level = getCampfireLevel(world.season, world.weights);
    const night = getNightFactor(world.weights);
    const poolAlpha = Math.min(0.85, level * (0.14 + night * 0.72));
    this.firePoolImage?.setAlpha(poolAlpha);
  }

  update(deltaMs: number, heroXs: readonly number[]): void {
    if (!this.hasDynamicFront || !this.dents || !this.frontTexture || !this.season) return;
    if (heroXs.length === 0 && !this.hasActiveDents) return;

    const physics = PALETTES[this.season].physics;
    const dents = this.dents;
    let changed = false;
    let anyActive = false;

    // 1. Плавное восстановление всех приминаний
    const recover = deltaMs * physics.recoverRate;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const prev = dents[i]!;
      if (prev > 0) {
        const next = prev > recover ? prev - recover : 0;
        dents[i] = next;
        changed = true;
        if (next > 0) anyActive = true;
      }
    }

    // 2. Приминание переднего слоя там, где сейчас стоят или идут герои
    const pressStep = Math.min(1, deltaMs * physics.pressRate);
    for (const heroX of heroXs) {
      if (Math.abs(heroX - CAMPFIRE_CENTER_X) < CAMPFIRE_CLEAR_RADIUS - 12) continue;
      const minIdx = Math.max(0, Math.floor((heroX - DENT_RADIUS_PX) / SAMPLE_STEP));
      const maxIdx = Math.min(SAMPLE_COUNT - 1, Math.ceil((heroX + DENT_RADIUS_PX) / SAMPLE_STEP));
      for (let i = minIdx; i <= maxIdx; i++) {
        const dist = Math.abs(i * SAMPLE_STEP - heroX);
        if (dist >= DENT_RADIUS_PX) continue;
        const target = Math.cos((dist / DENT_RADIUS_PX) * (Math.PI / 2)) ** 1.6;
        const current = dents[i]!;
        if (target > current) {
          dents[i] = current + (target - current) * pressStep;
          changed = true;
          anyActive = true;
        }
      }
    }

    this.hasActiveDents = anyActive;
    if (!changed) return;

    this.redrawCooldownMs -= deltaMs;
    if (this.redrawCooldownMs > 0) return;
    this.redrawCooldownMs = FRONT_REDRAW_INTERVAL_MS;

    this.redrawFront(this.season, true);
    this.frontTexture.refresh();
  }

  destroy(): void {
    this.clear();
    this.season = null;
    this.intensity = null;
  }

  private redrawFront(season: WorldSeason, full: boolean): void {
    const ctx = this.frontCtx;
    const baseHeights = this.frontBaseHeights;
    if (!ctx || !baseHeights) return;

    const palette = PALETTES[season];
    const maxDepth = palette.physics.maxDepth;
    const dents = this.dents;
    ctx.clearRect(0, 0, OVERLAY_BASE_WIDTH, FRONT_HEIGHT);

    ctx.beginPath();
    ctx.moveTo(0, FRONT_HEIGHT);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = i * SAMPLE_STEP;
      const baseH = baseHeights[i]!;
      const dent = dents ? dents[i]! * maxDepth : 0;
      const h = baseH > 0.5 ? Math.max(2.5, baseH - dent) : 0;
      ctx.lineTo(x, FRONT_HEIGHT - h);
    }
    ctx.lineTo(OVERLAY_BASE_WIDTH, FRONT_HEIGHT);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, FRONT_HEIGHT - 24, 0, FRONT_HEIGHT);
    grad.addColorStop(0, palette.frontStops[0]);
    grad.addColorStop(0.52, palette.frontStops[1]);
    grad.addColorStop(1, palette.frontStops[2]);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    let penDown = false;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = i * SAMPLE_STEP;
      const baseH = baseHeights[i]!;
      if (baseH < 2) {
        penDown = false;
        continue;
      }
      const dent = dents ? dents[i]! * maxDepth : 0;
      const h = Math.max(2.5, baseH - dent);
      if (!penDown) {
        ctx.moveTo(x, FRONT_HEIGHT - h + 0.8);
        penDown = true;
      } else {
        ctx.lineTo(x, FRONT_HEIGHT - h + 0.8);
      }
    }
    ctx.save();
    ctx.globalAlpha = full ? palette.rimAlphaFull : palette.rimAlphaLight;
    ctx.strokeStyle = palette.rimColor;
    ctx.lineWidth = full ? 1.5 : 1.1;
    ctx.stroke();
    ctx.restore();
  }

  private clear(): void {
    this.backImage?.destroy();
    this.frontImage?.destroy();
    this.firePoolImage?.destroy();
    this.backImage = null;
    this.frontImage = null;
    this.firePoolImage = null;
    this.frontTexture = null;
    this.frontCtx = null;
    this.frontBaseHeights = null;
    this.dents = null;
    this.hasActiveDents = false;
    this.redrawCooldownMs = 0;

    if (this.scene.textures?.exists(TEX_BACK)) this.scene.textures.remove(TEX_BACK);
    if (this.scene.textures?.exists(TEX_FRONT)) this.scene.textures.remove(TEX_FRONT);
    if (this.scene.textures?.exists(TEX_FIRE_POOL)) this.scene.textures.remove(TEX_FIRE_POOL);
  }
}
