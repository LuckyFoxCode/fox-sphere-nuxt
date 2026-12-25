import type Phaser from 'phaser';
import { getCampfireLevel, getNightFactor, type ResolvedWorld, type WorldSeason } from '#shared/world';
import type { SeasonIntensity } from '#shared/seasons';
import { OVERLAY_BASE_HEIGHT, OVERLAY_BASE_WIDTH } from '~/utils/overlayScale';
import {
  CAMPFIRE_CENTER_X,
  CAMPFIRE_CLEAR_RADIUS,
  FLOOR_PALETTES,
  FRONT_HEIGHT,
  SAMPLE_COUNT,
  SAMPLE_STEP,
  campfireClearFactor,
  computeDayTintHex,
  drawAutumnLeafList,
  drawFirePoolCanvas,
  drawGrassBlades,
  generateAutumnLeaves,
  generateGrassBlades,
  groundHeightAt,
  type AutumnLeaf,
  type GrassBlade,
} from '~/utils/worldFloorDraw';

// Слои глубины (Z-порядок) на полосе героев:
// Задний слой земли рисуется в DOM за деревом и ёлкой (WorldBackFloor.vue).
// 10 — сами спрайты героев (HeroAgent)
// 20 — передний слой земли (прикрывает ступни и основание дерева/ёлки, в полной теме мягко проминается под шагами)
// 21 — тёплый отблеск костра на земле вечером и ночью
export const HERO_SPRITE_DEPTH = 10;
const FLOOR_FRONT_DEPTH = 20;
const FIRE_POOL_DEPTH = 21;

const TEX_FRONT = 'world-floor-front';
const TEX_FIRE_POOL = 'world-floor-fire-pool';

const DENT_RADIUS_PX = 34;
const FRONT_REDRAW_INTERVAL_MS = 33; // ~30 Гц — плавно и легко для OBS

export class WorldFloor {
  private season: WorldSeason | null = null;
  private intensity: SeasonIntensity | null = null;
  private frontImage: Phaser.GameObjects.Image | null = null;
  private firePoolImage: Phaser.GameObjects.Image | null = null;
  private frontTexture: Phaser.Textures.CanvasTexture | null = null;
  private frontCtx: CanvasRenderingContext2D | null = null;
  private frontBaseHeights: Float32Array | null = null;
  private frontBlades: GrassBlade[] | null = null;
  private frontLeaves: AutumnLeaf[] | null = null;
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
    const alpha = full ? 0.96 : 0.86;

    // 1. Передний слой (CanvasTexture для мягкого приминания под ногами в полной теме)
    const frontBase = full ? 14 : 8;
    const frontAmp = full ? 5.5 : 3;
    this.frontBaseHeights = new Float32Array(SAMPLE_COUNT);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = i * SAMPLE_STEP;
      this.frontBaseHeights[i] = groundHeightAt(season, x, frontBase, frontAmp, 2.2) * campfireClearFactor(x);
    }
    const baseHeightAtX = (x: number) => {
      const idx = Math.max(0, Math.min(SAMPLE_COUNT - 1, Math.round(x / SAMPLE_STEP)));
      return this.frontBaseHeights?.[idx] ?? 0;
    };
    const palette = FLOOR_PALETTES[season];
    this.frontBlades =
      season === 'spring' || season === 'summer'
        ? generateGrassBlades(baseHeightAtX, palette.bladeColors, full, season === 'spring' ? 404 : 505, true)
        : null;
    this.frontLeaves =
      season === 'autumn' ? generateAutumnLeaves(baseHeightAtX, palette.bladeColors, full, 606, true) : null;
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

    // 2. Тёплый круг света от костра на земле
    this.scene.textures.addCanvas(TEX_FIRE_POOL, drawFirePoolCanvas());
    this.firePoolImage = this.scene.add
      .image(CAMPFIRE_CENTER_X, OVERLAY_BASE_HEIGHT, TEX_FIRE_POOL)
      .setOrigin(0.5, 1)
      .setDepth(FIRE_POOL_DEPTH)
      .setAlpha(0);
  }

  private applyLighting(world: ResolvedWorld): void {
    const tint = computeDayTintHex(world.season, world.weights);
    this.frontImage?.setTint(tint);

    const level = getCampfireLevel(world.season, world.weights);
    const night = getNightFactor(world.weights);
    const poolAlpha = Math.min(0.75, level * (0.12 + night * 0.65));
    this.firePoolImage?.setAlpha(poolAlpha);
  }

  update(deltaMs: number, heroXs: readonly number[]): void {
    if (!this.hasDynamicFront || !this.dents || !this.frontTexture || !this.season) return;
    if (heroXs.length === 0 && !this.hasActiveDents) return;

    const physics = FLOOR_PALETTES[this.season].physics;
    const dents = this.dents;
    let changed = false;
    let anyActive = false;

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

    const palette = FLOOR_PALETTES[season];
    const maxDepth = palette.physics.maxDepth;
    const dents = this.dents;
    ctx.clearRect(0, 0, OVERLAY_BASE_WIDTH, FRONT_HEIGHT);

    const sampleHeight = (i: number) => {
      const baseH = baseHeights[i]!;
      const dent = dents ? dents[i]! * maxDepth : 0;
      return baseH > 0.5 ? Math.max(2.5, baseH - dent) : 0;
    };

    const heightAtX = (x: number) => {
      const idx = Math.max(0, Math.min(SAMPLE_COUNT - 1, Math.round(x / SAMPLE_STEP)));
      return sampleHeight(idx);
    };

    ctx.beginPath();
    ctx.moveTo(0, FRONT_HEIGHT);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      ctx.lineTo(i * SAMPLE_STEP, FRONT_HEIGHT - sampleHeight(i));
    }
    ctx.lineTo(OVERLAY_BASE_WIDTH, FRONT_HEIGHT);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, FRONT_HEIGHT - 24, 0, FRONT_HEIGHT);
    grad.addColorStop(0, palette.frontStops[0]);
    grad.addColorStop(0.52, palette.frontStops[1]);
    grad.addColorStop(1, palette.frontStops[2]);
    ctx.fillStyle = grad;
    ctx.fill();

    if (season === 'winter') {
      ctx.beginPath();
      let penDown = false;
      for (let i = 0; i < SAMPLE_COUNT; i++) {
        const baseH = baseHeights[i]!;
        if (baseH < 2) {
          penDown = false;
          continue;
        }
        const h = sampleHeight(i);
        if (!penDown) {
          ctx.moveTo(i * SAMPLE_STEP, FRONT_HEIGHT - h + 0.8);
          penDown = true;
        } else {
          ctx.lineTo(i * SAMPLE_STEP, FRONT_HEIGHT - h + 0.8);
        }
      }
      ctx.save();
      ctx.globalAlpha = full ? palette.rimAlphaFull : palette.rimAlphaLight;
      ctx.strokeStyle = palette.rimColor;
      ctx.lineWidth = full ? 1.5 : 1.1;
      ctx.stroke();
      ctx.restore();
    } else if (this.frontBlades) {
      drawGrassBlades(ctx, FRONT_HEIGHT, heightAtX, this.frontBlades);
    } else if (this.frontLeaves) {
      drawAutumnLeafList(ctx, FRONT_HEIGHT, heightAtX, this.frontLeaves);
    }
  }

  private clear(): void {
    this.frontImage?.destroy();
    this.firePoolImage?.destroy();
    this.frontImage = null;
    this.firePoolImage = null;
    this.frontTexture = null;
    this.frontCtx = null;
    this.frontBaseHeights = null;
    this.frontBlades = null;
    this.frontLeaves = null;
    this.dents = null;
    this.hasActiveDents = false;
    this.redrawCooldownMs = 0;

    if (this.scene.textures?.exists(TEX_FRONT)) this.scene.textures.remove(TEX_FRONT);
    if (this.scene.textures?.exists(TEX_FIRE_POOL)) this.scene.textures.remove(TEX_FIRE_POOL);
  }
}
