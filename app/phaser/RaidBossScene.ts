import Phaser from 'phaser';
import { animDurationMs, combatSheet, COMBAT_ANIMS, type CombatAnim } from '#shared/combat';
import type { PassiveProcKind } from '#shared/passives';
import { getBossById } from '#shared/bosses';
import { getHeroById } from '#shared/heroes';
import { RAID_BOSS_CONFIG } from '#shared/raidBoss';
import { computeCanvasBackingSize } from '~/utils/overlayScale';

// Арена рейд-босса: босс справа, герои зрителей слева в два ряда. Бой считает бот; сцена только рисует
// выход героев, их удары, числа урона и конец боя. Героев по отдельности не больше SHOWN_HEROES.
export const RAID_ARENA_WIDTH = 960;
export const RAID_ARENA_HEIGHT = 360;
const GROUND_Y = RAID_ARENA_HEIGHT - 8;
const BOSS_X = RAID_ARENA_WIDTH - 190;
const SCALE = { heroes: 0.3, bosses: 0.68 } as const;
// Отступ от стоп до низа клетки листа (в пикселях листа), как в арене башни
const FOOT_PAD = { heroes: 88, bosses: 142 } as const;
const HERO_FIRST_X = 70;
const HERO_STEP_X = 78;
// Задний ряд ниже по глубине и чуть выше по экрану, сдвинут между передними
const BACK_ROW_DX = 39;
const BACK_ROW_DY = 30;
const LUNGE_PX = 26;
// Удар «попадает» примерно на середине анимации атаки
const HIT_AT_MS = 165;
// Не чаще: иначе десятки ударов в секунду превратят босса в вечно дёргающийся спрайт
const BOSS_HURT_GAP_MS = 380;
// Реплики героев: не больше стольких разом, чтобы быстрые вступления не превращались в кашу
const MAX_BUBBLES = 3;
const BUBBLE_MS = 2200;
const PHASE_TINTS = [0xffffff, 0xffb8b8, 0xff7878] as const;

type Hero = {
  sprite: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
  heroId: string;
  baseX: number;
  baseY: number;
};

const textureKey = (folder: string, id: string, anim: CombatAnim): string => `${folder}:${id}:${anim}`;

export class RaidBossScene extends Phaser.Scene {
  private heroes = new Map<string, Hero>();
  // Места заняты с момента команды, а не с момента, когда лист загрузился
  private reserved = new Set<string>();
  private boss: Phaser.GameObjects.Sprite | null = null;
  private bossId: string | null = null;
  private lastHurtAt = 0;
  private floaters: Phaser.GameObjects.Text[] = [];
  private bubbles: Phaser.GameObjects.Text[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  // Листы грузятся по одному: два load.start() подряд делили бы одно событие COMPLETE
  private loading: Promise<void> = Promise.resolve();
  private generation = 0;
  private renderScale: number;

  constructor(
    private readonly onReady: (scene: RaidBossScene) => void,
    renderScale = 1,
  ) {
    super({ key: 'RaidBossScene' });
    this.renderScale = renderScale;
  }

  create(): void {
    this.applyCamera();
    this.onReady(this);
  }

  setRenderScale(overlayScale: number): void {
    const { width, height, renderScale } = computeCanvasBackingSize(
      RAID_ARENA_WIDTH,
      RAID_ARENA_HEIGHT,
      overlayScale,
      window.devicePixelRatio || 1,
    );
    if (renderScale === this.renderScale && this.scale.width === width && this.scale.height === height) return;
    this.renderScale = renderScale;
    this.scale.resize(width, height);
    this.applyCamera();
  }

  private applyCamera(): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    cam.setZoom(this.renderScale);
    cam.centerOn(RAID_ARENA_WIDTH / 2, RAID_ARENA_HEIGHT / 2);
  }

  private ensure(folder: 'heroes' | 'bosses', id: string, frameWidth: number, frameHeight: number): Promise<void> {
    const run = async (): Promise<void> => {
      let queued = false;
      for (const anim of COMBAT_ANIMS) {
        const key = textureKey(folder, id, anim);
        if (this.textures.exists(key)) continue;
        this.load.spritesheet(key, `/${combatSheet(folder, id, anim).path}`, { frameWidth, frameHeight });
        queued = true;
      }
      if (queued) {
        await new Promise<void>((resolve) => {
          this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
          this.load.start();
        });
      }
      for (const anim of COMBAT_ANIMS) {
        const key = textureKey(folder, id, anim);
        if (this.anims.exists(key) || !this.textures.exists(key)) continue;
        const sheet = combatSheet(folder, id, anim);
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(key, { start: 0, end: sheet.frames - 1 }),
          frameRate: sheet.frameRate,
          repeat: sheet.repeat ? -1 : 0,
        });
      }
    };
    const job = this.loading.then(run);
    this.loading = job.catch(() => undefined);
    return job;
  }

  private later(ms: number, fn: () => void): void {
    this.timers.push(this.time.delayedCall(ms, fn));
  }

  clear(): void {
    this.generation += 1;
    for (const timer of this.timers) timer.remove();
    this.timers = [];
    this.tweens.killAll();
    for (const text of this.floaters) text.destroy();
    this.floaters = [];
    for (const bubble of this.bubbles) bubble.destroy();
    this.bubbles = [];
    for (const hero of this.heroes.values()) {
      hero.sprite.destroy();
      hero.label.destroy();
    }
    this.heroes.clear();
    this.reserved.clear();
    this.boss?.destroy();
    this.boss = null;
    this.bossId = null;
  }

  async showBoss(bossId: string): Promise<void> {
    const def = getBossById(bossId);
    if (!def) return;
    const generation = this.generation;
    await this.ensure('bosses', def.id, def.frameWidth, def.frameHeight);
    if (generation !== this.generation || this.boss) return;
    const y = GROUND_Y + FOOT_PAD.bosses * SCALE.bosses;
    const sprite = this.add.sprite(BOSS_X, y, textureKey('bosses', def.id, 'idle')).setOrigin(0.5, 1).setScale(SCALE.bosses).setDepth(3);
    sprite.play(textureKey('bosses', def.id, 'idle'));
    // Выходит справа: вся арена видит, что он «пришёл»
    sprite.setAlpha(0).setX(BOSS_X + 120);
    this.tweens.add({ targets: sprite, x: BOSS_X, alpha: 1, duration: 700, ease: 'Cubic.easeOut' });
    this.boss = sprite;
    this.bossId = def.id;
  }

  // Герой встаёт в ряд: чётные места - передний ряд, нечётные - задний
  async addHero(userId: string, heroId: string, name: string): Promise<void> {
    if (this.reserved.has(userId) || this.reserved.size >= RAID_BOSS_CONFIG.SHOWN_HEROES) return;
    const hero = getHeroById(heroId);
    const generation = this.generation;
    const slot = this.reserved.size;
    this.reserved.add(userId);
    const back = slot % 2 === 1;
    const baseX = HERO_FIRST_X + Math.floor(slot / 2) * HERO_STEP_X + (back ? BACK_ROW_DX : 0);
    const baseY = GROUND_Y - (back ? BACK_ROW_DY : 0);
    await this.ensure('heroes', hero.id, hero.frameWidth, hero.frameHeight);
    if (generation !== this.generation) return;

    const sprite = this.add
      .sprite(baseX - 90, baseY + FOOT_PAD.heroes * SCALE.heroes, textureKey('heroes', hero.id, 'running'))
      .setOrigin(0.5, 1)
      .setScale(SCALE.heroes)
      .setFlipX(true)
      .setDepth(back ? 1 : 2)
      .setAlpha(0);
    sprite.play(textureKey('heroes', hero.id, 'running'));
    const label = this.add
      .text(baseX, baseY - 100, name.length > 12 ? `${name.slice(0, 11)}…` : name, {
        fontFamily: 'sans-serif',
        fontStyle: 'bold',
        fontSize: '14px',
        color: '#f2ecf6',
        stroke: '#1b1b1f',
        strokeThickness: 5,
        resolution: this.renderScale,
      })
      .setOrigin(0.5, 1)
      .setDepth(5)
      .setAlpha(0);
    // Выбегает слева и встаёт на место
    this.tweens.add({
      targets: sprite,
      x: baseX,
      alpha: 1,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => sprite.play(textureKey('heroes', hero.id, 'idle')),
    });
    this.tweens.add({ targets: label, alpha: 1, duration: 400, delay: 300 });
    this.heroes.set(userId, { sprite, label, heroId, baseX, baseY });
  }

  // Реплика героя над именем в стиле Fox Glass. Если реплик уже MAX_BUBBLES, эта пропускается.
  // Позиция X поджимается к границам арены, чтобы реплики крайних бойцов не обрезались.
  say(userId: string, text: string): void {
    const hero = this.heroes.get(userId);
    if (!hero || this.bubbles.length >= MAX_BUBBLES) return;
    const bubble = this.add
      .text(hero.baseX, hero.baseY - 122, text, {
        fontFamily: "'Rubik Variable', sans-serif",
        fontStyle: '600',
        fontSize: '13.5px',
        color: '#f3f4f8',
        backgroundColor: '#141720',
        padding: { x: 9, y: 4 },
        resolution: this.renderScale,
      })
      .setOrigin(0.5, 1)
      .setDepth(6)
      .setAlpha(0)
      .setScale(0.6);
    const minX = bubble.width / 2 + 12;
    const maxX = RAID_ARENA_WIDTH - bubble.width / 2 - 12;
    bubble.setX(Math.min(Math.max(hero.baseX, minX), maxX));
    this.bubbles.push(bubble);
    this.tweens.add({ targets: bubble, alpha: 1, scale: 1, y: bubble.y - 8, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: bubble,
      alpha: 0,
      delay: BUBBLE_MS,
      duration: 300,
      onComplete: () => {
        this.bubbles = this.bubbles.filter((item) => item !== bubble);
        bubble.destroy();
      },
    });
  }

  // Удар героя: выпад в сторону босса, через HIT_AT_MS число над боссом. `userId` может быть не из числа
  // нарисованных (толпа): тогда только число
  hit(userId: string | null, damage: number, crit: boolean, proc?: PassiveProcKind): void {
    const hero = userId ? this.heroes.get(userId) : undefined;
    if (hero) {
      const key = (anim: CombatAnim) => textureKey('heroes', hero.heroId, anim);
      if (this.anims.exists(key('attacking'))) {
        hero.sprite.play(key('attacking'));
        hero.sprite.chain(key('idle'));
        this.tweens.add({
          targets: hero.sprite,
          x: hero.baseX + LUNGE_PX,
          duration: animDurationMs('attacking') / 2,
          yoyo: true,
          ease: 'Sine.easeOut',
        });
      }
    }
    this.later(HIT_AT_MS, () => {
      this.floatDamage(damage, crit ? 'crit' : 'normal', proc);
      this.hurtBoss(crit || proc === 'flash');
    });
  }

  // Толпа: удары героев, которых по отдельности не рисуем, одним серым числом
  crowd(damage: number): void {
    this.floatDamage(damage, 'crowd');
    this.hurtBoss(false);
  }

  private hurtBoss(strong: boolean): void {
    if (!this.boss || !this.bossId) return;
    const now = this.time.now;
    if (!strong && now - this.lastHurtAt < BOSS_HURT_GAP_MS) return;
    this.lastHurtAt = now;
    const hurt = textureKey('bosses', this.bossId, 'hurt');
    if (!this.anims.exists(hurt)) return;
    this.boss.play(hurt);
    this.boss.chain(textureKey('bosses', this.bossId, 'idle'));
    this.tweens.add({ targets: this.boss, x: BOSS_X + 8, duration: 40, yoyo: true, repeat: 1 });
  }

  private floatDamage(damage: number, kind: 'normal' | 'crit' | 'crowd', proc?: PassiveProcKind): void {
    let style = {
      normal: { size: '22px', color: '#f2ecf6', text: `${damage}` },
      crit: { size: '36px', color: '#ffd166', text: `${damage}!` },
      crowd: { size: '18px', color: '#a49ab0', text: `-${damage}` },
    }[kind];
    if (kind !== 'crowd' && proc) {
      if (proc === 'flash') {
        style = { size: kind === 'crit' ? '36px' : '27px', color: '#c084fc', text: `✦ ${damage}${kind === 'crit' ? '!' : ''}` };
      } else if (proc === 'double') {
        style = { size: kind === 'crit' ? '34px' : '24px', color: '#4ade80', text: `×2 ${damage}${kind === 'crit' ? '!' : ''}` };
      } else if (proc === 'fury' && kind !== 'crit') {
        style = { size: '24px', color: '#fb923c', text: `${damage}` };
      }
    }
    const text = this.add
      .text(BOSS_X + Phaser.Math.Between(-110, 110), GROUND_Y - 190 + Phaser.Math.Between(-60, 40), style.text, {
        fontFamily: 'sans-serif',
        fontStyle: 'bold',
        fontSize: style.size,
        color: style.color,
        stroke: '#1b1b1f',
        strokeThickness: kind === 'crit' ? 6 : 4,
        resolution: this.renderScale,
      })
      .setOrigin(0.5, 1)
      .setDepth(10)
      .setScale(kind === 'crit' ? 0.5 : 0.7);
    this.tweens.add({ targets: text, scale: kind === 'crit' ? 1.15 : 1, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: text,
      y: text.y - (kind === 'crit' ? 60 : 38),
      alpha: 0,
      delay: kind === 'crit' ? 420 : 260,
      duration: 520,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.floaters = this.floaters.filter((item) => item !== text);
        text.destroy();
      },
    });
    this.floaters.push(text);
  }

  // Смена фазы: босс краснеет и вздрагивает
  setPhase(phase: 0 | 1 | 2): void {
    if (!this.boss) return;
    this.boss.setTint(PHASE_TINTS[phase]);
    if (phase === 0) return;
    this.tweens.add({ targets: this.boss, scale: SCALE.bosses * 1.1, duration: 160, yoyo: true, ease: 'Sine.easeOut' });
    this.cameras.main.shake(260, 0.006);
  }

  // Босс побеждён: падает, герои подпрыгивают
  win(): void {
    if (this.boss && this.bossId) {
      this.boss.play(textureKey('bosses', this.bossId, 'dying'));
      const boss = this.boss;
      this.later(animDurationMs('dying') + 200, () => this.tweens.add({ targets: boss, alpha: 0, duration: 500 }));
    }
    let index = 0;
    for (const hero of this.heroes.values()) {
      this.tweens.add({
        targets: hero.sprite,
        y: hero.sprite.y - 16,
        duration: 220,
        delay: (index % 6) * 70,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeOut',
      });
      index += 1;
    }
  }

  // Время вышло: босс разворачивается и уходит вправо, герои остаются
  lose(): void {
    if (!this.boss || !this.bossId) return;
    const boss = this.boss;
    boss.play(textureKey('bosses', this.bossId, 'walking'));
    boss.setFlipX(true);
    this.tweens.add({ targets: boss, x: RAID_ARENA_WIDTH + 260, duration: 2400, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: boss, alpha: 0, duration: 800, delay: 1700 });
  }
}
