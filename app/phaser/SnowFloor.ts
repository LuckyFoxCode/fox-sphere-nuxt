import type Phaser from 'phaser';
import type { SeasonIntensity } from '#shared/seasons';
import { OVERLAY_BASE_HEIGHT, OVERLAY_BASE_WIDTH } from '~/utils/overlayScale';

// Слои глубины (Z-порядок) на полосе героев:
// 0  — задний слой сугробов (за героями, с проталиной вокруг костра)
// 10 — сами спрайты героев (HeroAgent)
// 20 — передний слой снега (прикрывает ступни и в полной теме мягко проминается под героями)
export const HERO_SPRITE_DEPTH = 10;
const SNOW_BACK_DEPTH = 0;
const SNOW_FRONT_DEPTH = 20;

const TEX_BACK = 'season-xmas-snow-back';
const TEX_FRONT = 'season-xmas-snow-front';

const BACK_HEIGHT = 68;
const FRONT_HEIGHT = 38;
const SAMPLE_STEP = 12;
const SAMPLE_COUNT = Math.floor(OVERLAY_BASE_WIDTH / SAMPLE_STEP) + 1;

// Костёр в SeasonChristmas.vue стоит по центру внизу (ширина 120 px, дрова ~74 px в центре)
const CAMPFIRE_CENTER_X = OVERLAY_BASE_WIDTH / 2;
const CAMPFIRE_MELT_RADIUS = 72;

// Ёлочка и подарки в SeasonChristmas.vue стоят справа внизу (right-2 = 8px, ширина 176px -> центр x = 1824):
// делаем прозрачное окно в заднем сугробе, чтобы ёлка и подарки сидели МЕЖДУ задним и передним слоями снега
const TREE_WINDOW_LEFT_X = 1756;
const TREE_WINDOW_RIGHT_X = 1894;

// Параметры динамического проминания переднего снега (только в полной теме)
const DENT_RADIUS_PX = 34;
const DENT_MAX_DEPTH_PX = 12;
const DENT_PRESS_RATE = 0.0085; // скорость проминания под ногами (1/мс)
const DENT_RECOVER_RATE = 0.00032; // плавное восстановление формы за ~3 сек после ухода героя
const FRONT_REDRAW_INTERVAL_MS = 33; // ~30 Гц на обновление текстуры вмятины — плавно и легко для OBS

const snowHeightAt = (x: number, base: number, amp: number, phaseShift: number): number => {
  const t = x / OVERLAY_BASE_WIDTH;
  const edgeBoost = Math.pow(Math.abs(t - 0.5) * 2, 1.8) * (amp * 0.65);
  const wave =
    Math.sin(t * Math.PI * 5 + phaseShift) * (amp * 0.42) +
    Math.cos(t * Math.PI * 11 + phaseShift * 1.7) * (amp * 0.24) +
    Math.sin(t * Math.PI * 19 + phaseShift * 0.6) * (amp * 0.12);
  return Math.max(4, base + edgeBoost + wave);
};

// Мягкий коэффициент проталины вокруг костра: 0 в центре под дровами, 1 за пределами радиуса
const campfireMeltFactor = (x: number): number => {
  const dist = Math.abs(x - CAMPFIRE_CENTER_X);
  if (dist >= CAMPFIRE_MELT_RADIUS) return 1;
  const inner = 36;
  if (dist <= inner) return 0;
  const t = (dist - inner) / (CAMPFIRE_MELT_RADIUS - inner);
  // smoothstep
  return t * t * (3 - 2 * t);
};

const drawBackCanvas = (full: boolean): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = OVERLAY_BASE_WIDTH;
  canvas.height = BACK_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const base = full ? 26 : 18;
  const amp = full ? 14 : 9;

  const heightAt = (x: number) => snowHeightAt(x, base, amp, 0.4) * campfireMeltFactor(x);

  const buildPath = (yShift: number) => {
    ctx.beginPath();
    ctx.moveTo(0, BACK_HEIGHT);
    for (let x = 0; x <= OVERLAY_BASE_WIDTH; x += SAMPLE_STEP) {
      const h = heightAt(x);
      ctx.lineTo(x, BACK_HEIGHT - h + yShift);
    }
    ctx.lineTo(OVERLAY_BASE_WIDTH, BACK_HEIGHT);
    ctx.closePath();
  };

  // Мягкая тёмная подложка под верхним контуром, чтобы снег читался и на светлых играх
  ctx.save();
  buildPath(-1.5);
  ctx.fillStyle = 'rgba(10, 16, 26, 0.32)';
  ctx.fill();
  ctx.restore();

  // Основное тело сугроба в холодной палитре Fox Glass
  buildPath(0);
  const bodyGrad = ctx.createLinearGradient(0, BACK_HEIGHT - (base + amp * 1.4), 0, BACK_HEIGHT);
  bodyGrad.addColorStop(0, '#eef5fb');
  bodyGrad.addColorStop(0.45, '#d5e2ee');
  bodyGrad.addColorStop(1, '#a9bfd2');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Тонкий морозный блик по верхнему гребню (только там, где снег не растаял)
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
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = full ? 2 : 1.5;
  ctx.stroke();

  // В полной теме — редкие статичные кристаллы-блики на снегу (0 нагрузки в рантайме)
  if (full) {
    let seed = 42;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < 42; i++) {
      const x = next() * OVERLAY_BASE_WIDTH;
      const maxH = heightAt(x) - 5;
      if (maxH <= 4) continue;
      const y = BACK_HEIGHT - 3 - next() * (maxH - 3);
      const r = 0.8 + next() * 1.1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Тёплый отблеск от костра по краям проталины
  const warmGrad = ctx.createRadialGradient(
    CAMPFIRE_CENTER_X,
    BACK_HEIGHT - 4,
    24,
    CAMPFIRE_CENTER_X,
    BACK_HEIGHT - 4,
    CAMPFIRE_MELT_RADIUS * 1.8,
  );
  warmGrad.addColorStop(0, 'rgba(232, 164, 84, 0.42)');
  warmGrad.addColorStop(0.5, 'rgba(232, 164, 84, 0.16)');
  warmGrad.addColorStop(1, 'rgba(232, 164, 84, 0)');
  ctx.save();
  buildPath(0);
  ctx.clip();
  ctx.fillStyle = warmGrad;
  ctx.fillRect(CAMPFIRE_CENTER_X - 160, 0, 320, BACK_HEIGHT);
  ctx.restore();

  // Окно в заднем сугробе под нижний ярус ёлки и подарки (передний сугроб остаётся поверх их основания!)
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

// Снежный пол в сцене героев: статичный задний сугроб с проталиной под костёр и передний слой,
// который в полной теме мягко проминается под ногами идущих героев и плавно восстанавливается.
export class SnowFloor {
  private intensity: SeasonIntensity | null = null;
  private backImage: Phaser.GameObjects.Image | null = null;
  private frontImage: Phaser.GameObjects.Image | null = null;
  private frontTexture: Phaser.Textures.CanvasTexture | null = null;
  private frontCtx: CanvasRenderingContext2D | null = null;
  private frontBaseHeights: Float32Array | null = null;
  private dents: Float32Array | null = null;
  private hasActiveDents = false;
  private redrawCooldownMs = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  get hasDynamicFront(): boolean {
    return this.intensity === 'full';
  }

  setIntensity(next: SeasonIntensity | null): void {
    if (next === this.intensity) return;
    this.clear();
    this.intensity = next;
    if (!next) return;

    const full = next === 'full';
    const alpha = full ? 0.96 : 0.84;

    // 1. Задний статичный слой сугробов
    this.scene.textures.addCanvas(TEX_BACK, drawBackCanvas(full));
    this.backImage = this.scene.add
      .image(0, OVERLAY_BASE_HEIGHT, TEX_BACK)
      .setOrigin(0, 1)
      .setDepth(SNOW_BACK_DEPTH)
      .setAlpha(alpha);

    // 2. Передний слой (CanvasTexture, чтобы в full-режиме обновлять вмятину без пересоздания текстур)
    const frontBase = full ? 15 : 8;
    const frontAmp = full ? 6 : 3.5;
    this.frontBaseHeights = new Float32Array(SAMPLE_COUNT);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = i * SAMPLE_STEP;
      this.frontBaseHeights[i] = snowHeightAt(x, frontBase, frontAmp, 2.2) * campfireMeltFactor(x);
    }
    this.dents = full ? new Float32Array(SAMPLE_COUNT) : null;

    const frontCanvas = document.createElement('canvas');
    frontCanvas.width = OVERLAY_BASE_WIDTH;
    frontCanvas.height = FRONT_HEIGHT;
    this.frontCtx = frontCanvas.getContext('2d');
    this.redrawFront(full);

    this.frontTexture = this.scene.textures.addCanvas(TEX_FRONT, frontCanvas);
    this.frontImage = this.scene.add
      .image(0, OVERLAY_BASE_HEIGHT, TEX_FRONT)
      .setOrigin(0, 1)
      .setDepth(SNOW_FRONT_DEPTH)
      .setAlpha(alpha);
  }

  update(deltaMs: number, heroXs: readonly number[]): void {
    if (!this.hasDynamicFront || !this.dents || !this.frontTexture) return;
    if (heroXs.length === 0 && !this.hasActiveDents) return;

    const dents = this.dents;
    let changed = false;
    let anyActive = false;

    // 1. Плавное восстановление всех вмятин
    const recover = deltaMs * DENT_RECOVER_RATE;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const prev = dents[i]!;
      if (prev > 0) {
        const next = prev > recover ? prev - recover : 0;
        dents[i] = next;
        changed = true;
        if (next > 0) anyActive = true;
      }
    }

    // 2. Проминание переднего сугроба в точках, где сейчас стоят или идут герои
    const pressStep = Math.min(1, deltaMs * DENT_PRESS_RATE);
    for (const heroX of heroXs) {
      if (Math.abs(heroX - CAMPFIRE_CENTER_X) < CAMPFIRE_MELT_RADIUS - 12) continue;
      const minIdx = Math.max(0, Math.floor((heroX - DENT_RADIUS_PX) / SAMPLE_STEP));
      const maxIdx = Math.min(SAMPLE_COUNT - 1, Math.ceil((heroX + DENT_RADIUS_PX) / SAMPLE_STEP));
      for (let i = minIdx; i <= maxIdx; i++) {
        const dist = Math.abs(i * SAMPLE_STEP - heroX);
        if (dist >= DENT_RADIUS_PX) continue;
        // Мягкий косинусный колокол под ступнями героя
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

    this.redrawFront(true);
    this.frontTexture.refresh();
  }

  destroy(): void {
    this.clear();
    this.intensity = null;
  }

  private redrawFront(full: boolean): void {
    const ctx = this.frontCtx;
    const baseHeights = this.frontBaseHeights;
    if (!ctx || !baseHeights) return;

    const dents = this.dents;
    ctx.clearRect(0, 0, OVERLAY_BASE_WIDTH, FRONT_HEIGHT);

    ctx.beginPath();
    ctx.moveTo(0, FRONT_HEIGHT);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = i * SAMPLE_STEP;
      const baseH = baseHeights[i]!;
      const dent = dents ? dents[i]! * DENT_MAX_DEPTH_PX : 0;
      const h = baseH > 0.5 ? Math.max(2.5, baseH - dent) : 0;
      ctx.lineTo(x, FRONT_HEIGHT - h);
    }
    ctx.lineTo(OVERLAY_BASE_WIDTH, FRONT_HEIGHT);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, FRONT_HEIGHT - 24, 0, FRONT_HEIGHT);
    grad.addColorStop(0, 'rgba(242, 248, 254, 0.94)');
    grad.addColorStop(0.52, 'rgba(212, 226, 240, 0.97)');
    grad.addColorStop(1, 'rgba(176, 196, 214, 0.99)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Тонкий верхний светлый край переднего сугроба (показывает изгиб вмятины при проходе героя)
    ctx.beginPath();
    let penDown = false;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = i * SAMPLE_STEP;
      const baseH = baseHeights[i]!;
      if (baseH < 2) {
        penDown = false;
        continue;
      }
      const dent = dents ? dents[i]! * DENT_MAX_DEPTH_PX : 0;
      const h = Math.max(2.5, baseH - dent);
      if (!penDown) {
        ctx.moveTo(x, FRONT_HEIGHT - h + 0.8);
        penDown = true;
      } else {
        ctx.lineTo(x, FRONT_HEIGHT - h + 0.8);
      }
    }
    ctx.strokeStyle = full ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = full ? 1.5 : 1.1;
    ctx.stroke();
  }

  private clear(): void {
    this.backImage?.destroy();
    this.frontImage?.destroy();
    this.backImage = null;
    this.frontImage = null;
    this.frontTexture = null;
    this.frontCtx = null;
    this.frontBaseHeights = null;
    this.dents = null;
    this.hasActiveDents = false;
    this.redrawCooldownMs = 0;

    if (this.scene.textures?.exists(TEX_BACK)) this.scene.textures.remove(TEX_BACK);
    if (this.scene.textures?.exists(TEX_FRONT)) this.scene.textures.remove(TEX_FRONT);
  }
}
