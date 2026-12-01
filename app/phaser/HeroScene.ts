import Phaser from 'phaser';
import { HEROES } from '#shared/heroes';
import { getRandomInt, WANDER_START_X } from '~/utils/wander';
import {
  CAMPFIRE_X_PERCENT,
  pickFreeSlot,
  randomVisitMs,
  randomWarmMs,
  meetingPoints,
  slotX,
} from '#shared/campfire';
import { setHeroLaneHost } from '~/utils/heroLane';
import { HeroAgent, heroIdleKey, heroWalkKey } from './HeroAgent';

export class HeroScene extends Phaser.Scene {
  private readonly agents = new Map<string, HeroAgent>();
  // userId -> место у костра; пока герой греется, место занято
  private readonly slots = new Map<string, number>();
  private campfire = false;

  constructor() {
    super({ key: 'HeroScene' });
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

    setHeroLaneHost({
      addHero: (userId, heroId) => this.addHero(userId, heroId),
      attachLabel: (userId, label) => this.agents.get(userId)?.setLabel(label),
      removeHero: (userId) => this.removeHero(userId),
      setCampfire: (on) => this.setCampfire(on),
      warm: (userId) => this.warm(userId),
      visit: (userId, targetId) => this.visit(userId, targetId),
      isWarming: (userId) => this.slots.has(userId),
    });

    this.events.on(Phaser.Scenes.Events.UPDATE, this.handleUpdate, this);
    this.events.on(Phaser.Scenes.Events.SHUTDOWN, this.handleTeardown, this);
    this.events.on(Phaser.Scenes.Events.DESTROY, this.handleTeardown, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
  }

  private addHero(userId: string, heroId: string): void {
    this.removeHero(userId);
    const startX = getRandomInt(WANDER_START_X.min, WANDER_START_X.max);
    this.agents.set(userId, new HeroAgent(this, heroId, startX));
  }

  // Костёр включается вместе с темой. Выключение ничего не обрывает: греющиеся доживают свои 10-15 секунд
  private setCampfire(on: boolean): void {
    this.campfire = on;
  }

  // Герой идёт к ближайшему свободному месту у костра; false, если костра нет, героя нет или круг полон
  private warm(userId: string): boolean {
    const agent = this.agents.get(userId);
    if (!this.campfire || !agent) return false;

    const taken = new Set(this.slots.values());
    const current = this.slots.get(userId);
    if (current !== undefined) taken.delete(current);
    const slot = pickFreeSlot(taken, agent.xPercent);
    if (slot === null) return false;

    this.slots.set(userId, slot);
    agent.goTo(slotX(slot), randomWarmMs(), CAMPFIRE_X_PERCENT, () => {
      // Место отпускаем только если оно всё ещё наше: новый заход мог занять другое
      if (this.slots.get(userId) === slot) this.slots.delete(userId);
    });
    return true;
  }

  // @упоминание. Греется один из двоих — второй садится рядом у костра; иначе оба идут навстречу
  // и встречаются посередине, лицом друг к другу
  private visit(userId: string, targetId: string): boolean {
    const agent = this.agents.get(userId);
    const target = this.agents.get(targetId);
    if (!this.campfire || !agent || !target || userId === targetId) return false;

    const authorWarming = this.slots.has(userId);
    const targetWarming = this.slots.has(targetId);
    if (authorWarming && !targetWarming && this.warm(targetId)) return true;
    if (targetWarming && !authorWarming && this.warm(userId)) return true;
    if (authorWarming && targetWarming) return true;

    const authorX = agent.xPercent;
    const targetX = target.xPercent;
    const meet = meetingPoints(authorX, targetX);
    const hold = randomVisitMs();
    agent.goTo(meet.author, hold, meet.target);
    target.goTo(meet.target, hold, meet.author);
    return true;
  }

  private removeHero(userId: string): void {
    this.slots.delete(userId);
    const agent = this.agents.get(userId);
    if (!agent) return;
    agent.destroy();
    this.agents.delete(userId);
  }

  private handleUpdate(): void {
    for (const agent of this.agents.values()) agent.syncLabel();
  }

  private handleResize(): void {
    for (const agent of this.agents.values()) agent.reposition();
  }

  // `Game.destroy()` шлёт только DESTROY и сразу обнуляет `scene.add`, а мост, привязанный к
  // мёртвой сцене, упал бы на следующем спавне. Поэтому снимаем и на SHUTDOWN, и на DESTROY;
  // повторный вызов безвреден.
  private handleTeardown(): void {
    setHeroLaneHost(null);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    for (const userId of [...this.agents.keys()]) this.removeHero(userId);
  }
}
