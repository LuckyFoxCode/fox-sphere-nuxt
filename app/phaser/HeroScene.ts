import Phaser from 'phaser';
import { HEROES } from '#shared/heroes';
import { OVERLAY_BASE_HEIGHT, OVERLAY_BASE_WIDTH, computeCanvasBackingSize } from '~/utils/overlayScale';
import { getRandomInt, WANDER_START_X } from '~/utils/wander';
import { setHeroLaneHost } from '~/utils/heroLane';
import { HeroAgent, heroIdleKey, heroWalkKey } from './HeroAgent';

export class HeroScene extends Phaser.Scene {
  private readonly agents = new Map<string, HeroAgent>();
  private renderScale: number;

  constructor(renderScale = 1) {
    super({ key: 'HeroScene' });
    this.renderScale = renderScale;
  }

  // Все спрайтшиты каталога грузятся сразу: герой на сцене может смениться в любой момент (!use)
  preload(): void {
    for (const hero of HEROES) {
      const frameSize = { frameWidth: hero.frameWidth, frameHeight: hero.frameHeight };
      this.load.spritesheet(heroIdleKey(hero.id), `/${hero.idle.path}`, frameSize);
      this.load.spritesheet(heroWalkKey(hero.id), `/${hero.walk.path}`, frameSize);
    }
  }

  create(): void {
    for (const hero of HEROES) {
      this.anims.create({
        key: heroIdleKey(hero.id),
        frames: this.anims.generateFrameNumbers(heroIdleKey(hero.id), { start: 0, end: hero.idle.frames - 1 }),
        frameRate: hero.idle.frameRate,
        repeat: -1,
      });
      this.anims.create({
        key: heroWalkKey(hero.id),
        frames: this.anims.generateFrameNumbers(heroWalkKey(hero.id), { start: 0, end: hero.walk.frames - 1 }),
        frameRate: hero.walk.frameRate,
        repeat: -1,
      });
    }

    this.applyCamera();

    setHeroLaneHost({
      addHero: (userId, heroId) => this.addHero(userId, heroId),
      attachLabel: (userId, label) => this.agents.get(userId)?.setLabel(label),
      removeHero: (userId) => this.removeHero(userId),
    });

    this.events.on(Phaser.Scenes.Events.UPDATE, this.handleUpdate, this);
    this.events.on(Phaser.Scenes.Events.SHUTDOWN, this.handleTeardown, this);
    this.events.on(Phaser.Scenes.Events.DESTROY, this.handleTeardown, this);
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

  private addHero(userId: string, heroId: string): void {
    this.removeHero(userId);
    const startX = getRandomInt(WANDER_START_X.min, WANDER_START_X.max);
    this.agents.set(userId, new HeroAgent(this, heroId, startX));
  }

  private removeHero(userId: string): void {
    const agent = this.agents.get(userId);
    if (!agent) return;
    agent.destroy();
    this.agents.delete(userId);
  }

  private handleUpdate(): void {
    for (const agent of this.agents.values()) agent.syncLabel();
  }

  // `Game.destroy()` шлёт только DESTROY и сразу обнуляет `scene.add`, а мост, привязанный к
  // мёртвой сцене, упал бы на следующем спавне. Поэтому снимаем и на SHUTDOWN, и на DESTROY;
  // повторный вызов безвреден.
  private handleTeardown(): void {
    setHeroLaneHost(null);
    for (const userId of [...this.agents.keys()]) this.removeHero(userId);
  }
}
