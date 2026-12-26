import Phaser from 'phaser';
import { animDurationMs, combatSheet, COMBAT_ANIMS, type CombatAnim } from '#shared/combat';
import type { PassiveProcKind } from '#shared/passives';
import type { TowerFightPayload } from '#shared/events';
import { getHeroById } from '#shared/heroes';
import { getBossById } from '#shared/bosses';
import { fightDurationMs, INTRO_MS, TOWER_CONFIG, TURN_MS } from '#shared/tower';
import { computeCanvasBackingSize } from '~/utils/overlayScale';

export const ARENA_WIDTH = 560;
export const ARENA_HEIGHT = 150;
const GROUND_Y = ARENA_HEIGHT - 6;
const HERO_X = 128;
const PARTY_HOST_X = 186;
const PARTY_HELPER_X = 76;
const ENEMY_X = ARENA_WIDTH - 115;
// Босс нарисован крупнее героя: масштаб меньше, чтобы голова не упиралась в полоску здоровья
const SCALE = { heroes: 0.3, bosses: 0.25 } as const;
// Отступ от стоп до низа клетки листа (в пикселях листа), измерен по альфа-каналу
const FOOT_PAD = { heroes: 88, bosses: 142 } as const;
const LUNGE_PX = 40;
// Удар «попадает» примерно на середине анимации атаки
const HIT_AT_MS = 165;

export type TowerHooks = {
  // После каждого удара: обе стороны уже в новом состоянии здоровья
  onTurn: (turn: TowerFightPayload['turns'][number]) => void;
  // Падение проигравшего началось: пора показать итог
  onResult: (won: boolean) => void;
  onEnd: () => void;
};

type Side = {
  sprite: Phaser.GameObjects.Sprite;
  folder: 'heroes' | 'bosses';
  id: string;
  baseX: number;
};

const textureKey = (folder: string, id: string, anim: CombatAnim): string => `${folder}:${id}:${anim}`;

export class TowerScene extends Phaser.Scene {
  private sides: Side[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private floaters: Phaser.GameObjects.GameObject[] = [];
  private renderScale: number;

  constructor(
    private readonly onReady: (scene: TowerScene) => void,
    renderScale = 1,
  ) {
    super({ key: 'TowerScene' });
    this.renderScale = renderScale;
  }

  create(): void {
    this.applyCamera();
    this.onReady(this);
  }

  setRenderScale(overlayScale: number): void {
    const { width, height, renderScale } = computeCanvasBackingSize(
      ARENA_WIDTH,
      ARENA_HEIGHT,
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
    cam.centerOn(ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
  }

  // Листы грузятся при первом бою и остаются в кэше: в OBS они одни и те же, по сети идут один раз
  private ensure(folder: 'heroes' | 'bosses', id: string, frameWidth: number, frameHeight: number): Promise<void> {
    let queued = false;
    for (const anim of COMBAT_ANIMS) {
      const key = textureKey(folder, id, anim);
      if (this.textures.exists(key)) continue;
      this.load.spritesheet(key, `/${combatSheet(folder, id, anim).path}`, { frameWidth, frameHeight });
      queued = true;
    }
    const finish = () => {
      for (const anim of COMBAT_ANIMS) {
        const key = textureKey(folder, id, anim);
        if (this.anims.exists(key)) continue;
        const sheet = combatSheet(folder, id, anim);
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(key, { start: 0, end: sheet.frames - 1 }),
          frameRate: sheet.frameRate,
          repeat: sheet.repeat ? -1 : 0,
        });
      }
    };
    if (!queued) {
      finish();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.load.once(Phaser.Loader.Events.COMPLETE, () => {
        finish();
        resolve();
      });
      this.load.start();
    });
  }

  private makeSide(folder: 'heroes' | 'bosses', id: string, x: number, facing: 'left' | 'right', tint: number | null): Side {
    const sprite = this.add.sprite(x, GROUND_Y + FOOT_PAD[folder] * SCALE[folder], textureKey(folder, id, 'idle')).setOrigin(0.5, 1);
    sprite.setScale(SCALE[folder]);
    // Все листы нарисованы лицом влево: справа соперник смотрит как есть, герой слева отражается
    sprite.setFlipX(facing === 'right');
    if (tint !== null) sprite.setTint(tint);
    sprite.play(textureKey(folder, id, 'idle'));
    return { sprite, folder, id, baseX: x };
  }

  private anim(side: Side, anim: CombatAnim, then?: CombatAnim): void {
    side.sprite.play(textureKey(side.folder, side.id, anim));
    if (then) side.sprite.chain(textureKey(side.folder, side.id, then));
  }

  // Цифра урона всплывает над целью и тает; цвет отличает удар героя, врага и прок пассивки
  private floatDamage(target: Side, damage: number, byHero: boolean, lethal: boolean, proc?: PassiveProcKind): void {
    const val = Math.max(1, Math.round(damage));
    let label = `-${val}`;
    let color = byHero ? '#ffd166' : '#ff6b6b';
    let fontSize = lethal ? '26px' : '20px';

    if (proc === 'crit') {
      label = `-${val}!`;
      color = '#ffd166';
      fontSize = lethal ? '28px' : '24px';
    } else if (proc === 'thorns') {
      label = `🛡 -${val}`;
      color = '#38bdf8';
    } else if (proc === 'fury') {
      label = `🔥 -${val}`;
      color = '#fb923c';
    } else if (proc === 'pierce') {
      label = `✦ -${val}`;
      color = '#c084fc';
    } else if (proc === 'double') {
      label = `×2 -${val}`;
      color = '#4ade80';
    }

    const text = this.add
      .text(target.baseX, GROUND_Y - 70, label, {
        fontFamily: 'sans-serif',
        fontStyle: 'bold',
        fontSize,
        color,
        stroke: '#1b1b1f',
        strokeThickness: 4,
        resolution: this.renderScale,
      })
      .setOrigin(0.5, 1)
      .setDepth(10)
      .setScale(0.6);
    // Лёгкий разнос по горизонтали, чтобы подряд идущие цифры не слипались
    text.x += Phaser.Math.Between(-14, 14);
    this.tweens.add({ targets: text, scale: 1, duration: 120, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: text,
      y: text.y - 34,
      alpha: 0,
      delay: 220,
      duration: 480,
      ease: 'Sine.easeIn',
      onComplete: () => text.destroy(),
    });
    this.floaters.push(text);
  }

  private later(ms: number, fn: () => void): void {
    this.timers.push(this.time.delayedCall(ms, fn));
  }

  clear(): void {
    for (const timer of this.timers) timer.remove();
    this.timers = [];
    this.tweens.killAll();
    for (const item of this.floaters) item.destroy();
    this.floaters = [];
    for (const side of this.sides) side.sprite.destroy();
    this.sides = [];
  }

  async play(fight: TowerFightPayload, hooks: TowerHooks): Promise<void> {
    this.clear();
    const hero = getHeroById(fight.heroId);
    const heroSkin = fight.heroSkin || hero.id;
    const helperDef = fight.helper ? getHeroById(fight.helper.heroId) : null;
    const enemyFolder = fight.enemy.kind === 'boss' ? 'bosses' : 'heroes';
    const enemyBaseId = enemyFolder === 'heroes' ? (fight.enemy.spriteId.split('/')[0] ?? fight.enemy.spriteId) : fight.enemy.spriteId;
    const enemyDef = enemyFolder === 'bosses' ? getBossById(fight.enemy.spriteId) : getHeroById(enemyBaseId);
    if (!enemyDef) {
      hooks.onEnd();
      return;
    }

    await this.ensure('heroes', heroSkin, hero.frameWidth, hero.frameHeight);
    if (fight.helper && helperDef) {
      await this.ensure('heroes', fight.helper.spriteId, helperDef.frameWidth, helperDef.frameHeight);
    }
    await this.ensure(enemyFolder, fight.enemy.spriteId, enemyDef.frameWidth, enemyDef.frameHeight);
    // Пока грузились листы, мог прийти другой бой: тогда этот уже не нужен
    this.clear();

    const isParty = Boolean(fight.helper && helperDef);
    const helperSide =
      isParty && fight.helper
        ? this.makeSide('heroes', fight.helper.spriteId, PARTY_HELPER_X, 'right', fight.helper.tint)
        : null;
    const heroSide = this.makeSide('heroes', heroSkin, isParty ? PARTY_HOST_X : HERO_X, 'right', null);
    const enemySide = this.makeSide(enemyFolder, fight.enemy.spriteId, ENEMY_X, 'left', fight.enemy.tint);
    if (helperSide) {
      helperSide.sprite.setDepth(1);
      heroSide.sprite.setDepth(2);
      enemySide.sprite.setDepth(2);
      this.sides = [helperSide, heroSide, enemySide];
    } else {
      this.sides = [heroSide, enemySide];
    }

    let heroDead = false;
    let helperDead = !helperSide;
    const lastIndex = fight.turns.length - 1;

    const hitTarget = (target: Side, damage: number, byHero: boolean, diedNow: boolean, proc?: TowerFightPayload['turns'][number]['proc']) => {
      this.floatDamage(target, damage, byHero, diedNow, proc);
      if (diedNow) {
        this.anim(target, 'dying');
      } else {
        this.anim(target, 'hurt', 'idle');
        this.tweens.add({
          targets: target.sprite,
          x: target.baseX + (byHero ? 1 : -1) * 10,
          duration: 40,
          yoyo: true,
          repeat: 1,
        });
      }
    };

    fight.turns.forEach((turn, index) => {
      const attacker =
        turn.by === 'hero' ? heroSide : turn.by === 'helper' && helperSide ? helperSide : enemySide;
      const dir = turn.by === 'enemy' ? -1 : 1;
      const start = INTRO_MS + index * TURN_MS;
      const lethal = index === lastIndex;

      this.later(start, () => {
        if (turn.proc === 'thorns') return;
        this.anim(attacker, 'attacking', 'idle');
        this.tweens.add({
          targets: attacker.sprite,
          x: attacker.baseX + dir * LUNGE_PX,
          duration: animDurationMs('attacking') / 2,
          yoyo: true,
          ease: 'Sine.easeOut',
        });
      });

      this.later(start + HIT_AT_MS, () => {
        hooks.onTurn(turn);

        if (turn.by === 'hero' || turn.by === 'helper') {
          const enemyDied = lethal && fight.won;
          hitTarget(enemySide, turn.damage, true, enemyDied, turn.proc);
          if (lethal) hooks.onResult(fight.won);
          return;
        }

        if (turn.aoe && helperSide) {
          if (!heroDead) {
            const diedNow = turn.heroHp <= 0;
            if (diedNow) heroDead = true;
            hitTarget(heroSide, turn.damage, false, diedNow);
          }
          if (!helperDead) {
            const diedNow = (turn.helperHp ?? 0) <= 0;
            if (diedNow) helperDead = true;
            hitTarget(helperSide, turn.helperDamage ?? turn.damage, false, diedNow);
          }
          if (lethal) hooks.onResult(fight.won);
          return;
        }

        if (turn.target === 'helper' && helperSide) {
          const diedNow = !helperDead && (turn.helperHp ?? 0) <= 0;
          if (diedNow) helperDead = true;
          hitTarget(helperSide, turn.damage, false, diedNow, turn.proc);
        } else {
          const diedNow = !heroDead && turn.heroHp <= 0;
          if (diedNow) heroDead = true;
          hitTarget(heroSide, turn.damage, false, diedNow, turn.proc);
        }
        if (lethal) hooks.onResult(fight.won);
      });
    });

    const totalMs = fightDurationMs(fight.turns.length, Boolean(fight.won && fight.firstConquer));
    this.later(totalMs - 400, () => {
      this.tweens.add({
        targets: this.sides.map((side) => side.sprite),
        alpha: 0,
        duration: 380,
      });
    });
    this.later(totalMs, () => hooks.onEnd());
  }
}

// Пауза после последнего удара показана на экране итогом: константа общая с ботом
export const ARENA_END_PAUSE_MS = TOWER_CONFIG.END_PAUSE_MS;
