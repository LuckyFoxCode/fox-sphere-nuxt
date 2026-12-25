import Phaser from 'phaser';
import { getHeroById, getHeroSheet } from '#shared/heroes';
import type { SeasonIntensity } from '#shared/seasons';
import { OVERLAY_BASE_HEIGHT, OVERLAY_BASE_WIDTH, computeCanvasBackingSize } from '~/utils/overlayScale';
import { getRandomInt, WANDER_START_X } from '~/utils/wander';
import { setHeroLaneHost } from '~/utils/heroLane';
import { HeroAgent, heroIdleKey, heroWalkKey } from './HeroAgent';
import { SnowFloor } from './SnowFloor';

// Через сколько после ухода последнего зрителя с этим скином выгружать текстуры из GPU/VRAM (OBS 60 FPS)
const TEXTURE_EVICT_DELAY_MS = 60_000;

export class HeroScene extends Phaser.Scene {
  private readonly agents = new Map<string, HeroAgent>();
  // Ожидающие загрузки текстур: userId -> skinKey и подпись (если она пришла раньше окончания загрузки)
  private readonly wantedSkin = new Map<string, string>();
  private readonly pendingLabels = new Map<string, HTMLElement>();
  // Подсчёт активных зрителей на каждый скин и таймеры отложенной выгрузки из видеопамяти
  private readonly skinRefs = new Map<string, number>();
  private readonly evictTimers = new Map<string, ReturnType<typeof setTimeout>>();
  // Очередь загрузки: два одновременных `this.load.start()` в Phaser делят одно событие COMPLETE
  private loading: Promise<void> = Promise.resolve();
  private disposed = false;
  private renderScale: number;
  private snowIntensity: SeasonIntensity | null;
  private snowFloor: SnowFloor | null = null;
  private readonly heroXs: number[] = [];

  constructor(renderScale = 1, snowIntensity: SeasonIntensity | null = null) {
    super({ key: 'HeroScene' });
    this.renderScale = renderScale;
    this.snowIntensity = snowIntensity;
  }

  // На старте ничего не предзагружаем: 45+ наборов спрайтов съели бы >1 ГБ VRAM в OBS.
  // Текстуры грузятся лениво, только для тех героев, кто реально вышел на полосу.
  create(): void {
    this.disposed = false;
    this.applyCamera();

    this.snowFloor = new SnowFloor(this);
    this.snowFloor.setIntensity(this.snowIntensity);

    setHeroLaneHost({
      addHero: (userId, skinKey) => this.addHero(userId, skinKey),
      attachLabel: (userId, label) => this.attachLabel(userId, label),
      removeHero: (userId) => this.removeHero(userId),
    });

    this.events.on(Phaser.Scenes.Events.UPDATE, this.handleUpdate, this);
    this.events.on(Phaser.Scenes.Events.SHUTDOWN, this.handleTeardown, this);
    this.events.on(Phaser.Scenes.Events.DESTROY, this.handleTeardown, this);
  }

  setSnowIntensity(intensity: SeasonIntensity | null): void {
    this.snowIntensity = intensity;
    if (!this.disposed) this.snowFloor?.setIntensity(intensity);
  }

  // При смене размера окна OBS перестраивает буфер canvas под нативные пиксели, логика остаётся в 1920×1080
  setRenderScale(overlayScale: number): void {
    const { width, height, renderScale } = computeCanvasBackingSize(
      OVERLAY_BASE_WIDTH,
      OVERLAY_BASE_HEIGHT,
      overlayScale,
      window.devicePixelRatio || 1,
    );
    if (renderScale === this.renderScale && this.scale.width === width && this.scale.height === height) return;
    this.renderScale = renderScale;
    this.scale.resize(width, height);
    this.applyCamera();
    for (const agent of this.agents.values()) agent.syncLabel(true);
  }

  private applyCamera(): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    cam.setZoom(this.renderScale);
    cam.centerOn(OVERLAY_BASE_WIDTH / 2, OVERLAY_BASE_HEIGHT / 2);
  }

  private ensureSkin(skinKey: string): Promise<void> {
    const run = async (): Promise<void> => {
      if (this.disposed) return;
      const heroId = skinKey.split('/')[0] ?? skinKey;
      const hero = getHeroById(heroId);
      const idleKey = heroIdleKey(skinKey);
      const walkKey = heroWalkKey(skinKey);
      const idleSheet = getHeroSheet(hero, 'idle', skinKey);
      const walkSheet = getHeroSheet(hero, 'walking', skinKey);
      const frameSize = { frameWidth: hero.frameWidth, frameHeight: hero.frameHeight };

      let queued = false;
      if (!this.textures.exists(idleKey)) {
        this.load.spritesheet(idleKey, `/${idleSheet.path}`, frameSize);
        queued = true;
      }
      if (!this.textures.exists(walkKey)) {
        this.load.spritesheet(walkKey, `/${walkSheet.path}`, frameSize);
        queued = true;
      }

      if (queued) {
        await new Promise<void>((resolve) => {
          this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
          this.load.start();
        });
      }

      if (this.disposed) return;
      if (!this.anims.exists(idleKey) && this.textures.exists(idleKey)) {
        this.anims.create({
          key: idleKey,
          frames: this.anims.generateFrameNumbers(idleKey, { start: 0, end: idleSheet.frames - 1 }),
          frameRate: idleSheet.frameRate,
          repeat: -1,
        });
      }
      if (!this.anims.exists(walkKey) && this.textures.exists(walkKey)) {
        this.anims.create({
          key: walkKey,
          frames: this.anims.generateFrameNumbers(walkKey, { start: 0, end: walkSheet.frames - 1 }),
          frameRate: walkSheet.frameRate,
          repeat: -1,
        });
      }
    };

    const next = this.loading.then(run, run);
    this.loading = next;
    return next;
  }

  private retainSkin(skinKey: string): void {
    const pendingEvict = this.evictTimers.get(skinKey);
    if (pendingEvict) {
      clearTimeout(pendingEvict);
      this.evictTimers.delete(skinKey);
    }
    this.skinRefs.set(skinKey, (this.skinRefs.get(skinKey) ?? 0) + 1);
  }

  private releaseSkin(skinKey: string): void {
    const next = (this.skinRefs.get(skinKey) ?? 1) - 1;
    if (next > 0) {
      this.skinRefs.set(skinKey, next);
      return;
    }
    this.skinRefs.delete(skinKey);
    if (this.disposed) return;

    const timer = setTimeout(() => {
      this.evictTimers.delete(skinKey);
      if (this.disposed || (this.skinRefs.get(skinKey) ?? 0) > 0) return;
      const idleKey = heroIdleKey(skinKey);
      const walkKey = heroWalkKey(skinKey);
      if (this.anims.exists(idleKey)) this.anims.remove(idleKey);
      if (this.anims.exists(walkKey)) this.anims.remove(walkKey);
      if (this.textures.exists(idleKey)) this.textures.remove(idleKey);
      if (this.textures.exists(walkKey)) this.textures.remove(walkKey);
    }, TEXTURE_EVICT_DELAY_MS);
    this.evictTimers.set(skinKey, timer);
  }

  private addHero(userId: string, skinKey: string): void {
    this.removeAgentOnly(userId);
    this.wantedSkin.set(userId, skinKey);

    void this.ensureSkin(skinKey).then(() => {
      if (this.disposed || this.wantedSkin.get(userId) !== skinKey) return;
      if (!this.textures.exists(heroIdleKey(skinKey))) return;

      this.removeAgentOnly(userId);
      this.retainSkin(skinKey);
      const startX = getRandomInt(WANDER_START_X.min, WANDER_START_X.max);
      const agent = new HeroAgent(this, skinKey, startX);
      this.agents.set(userId, agent);

      const label = this.pendingLabels.get(userId);
      if (label) agent.setLabel(label);
    });
  }

  private attachLabel(userId: string, label: HTMLElement): void {
    this.pendingLabels.set(userId, label);
    this.agents.get(userId)?.setLabel(label);
  }

  private removeAgentOnly(userId: string): void {
    const agent = this.agents.get(userId);
    if (!agent) return;
    const prevSkin = agent.skinKey;
    agent.destroy();
    this.agents.delete(userId);
    this.releaseSkin(prevSkin);
  }

  private removeHero(userId: string): void {
    this.wantedSkin.delete(userId);
    this.pendingLabels.delete(userId);
    this.removeAgentOnly(userId);
  }

  private handleUpdate(_time: number, delta: number): void {
    const dynamicSnow = Boolean(this.snowFloor?.hasDynamicFront);
    this.heroXs.length = 0;
    for (const agent of this.agents.values()) {
      agent.syncLabel();
      if (dynamicSnow) this.heroXs.push(agent.x);
    }
    if (dynamicSnow) this.snowFloor?.update(delta, this.heroXs);
  }

  // `Game.destroy()` шлёт только DESTROY и сразу обнуляет `scene.add`, а мост, привязанный к
  // мёртвой сцене, упал бы на следующем спавне. Поэтому снимаем и на SHUTDOWN, и на DESTROY;
  // повторный вызов безвреден.
  private handleTeardown(): void {
    this.disposed = true;
    setHeroLaneHost(null);
    this.snowFloor?.destroy();
    this.snowFloor = null;
    for (const timer of this.evictTimers.values()) clearTimeout(timer);
    this.evictTimers.clear();
    this.wantedSkin.clear();
    this.pendingLabels.clear();
    for (const userId of [...this.agents.keys()]) this.removeAgentOnly(userId);
    this.skinRefs.clear();
  }
}
