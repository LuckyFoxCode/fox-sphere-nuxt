// Башня героев: правила, этажи, противники и сам бой. Чистые функции без базы и сети: бот считает
// по ним результат, оверлей проигрывает те же ходы, а баланс можно прогнать скриптом.
// Числа - первая версия из docs/IDEAS.md; урон и защита врага в IDEAS не заданы, это допущение.
import { getHeroById, getHeroStats, HEROES, type HeroRole, type HeroStats } from './heroes';
import { getBossById } from './bosses';
import {
  getPassiveTier,
  PASSIVE_COMBAT_1V1,
  tierIndex,
  type PassiveProcKind,
  type PassiveTier,
} from './passives';
import { currentBonus, type TowerBonus } from './towerBonus';

export const TOWER_CONFIG = {
  ATTEMPTS_PER_DAY: 7,
  BOSS_EVERY: 5,
  // Пауза после последнего удара, пока играет падение и показывается итог
  END_PAUSE_MS: 1700,
  // Тот же бой вызывает следующий через эту паузу
  GAP_MS: 600,
} as const;

// Босс этажа: этаж -> id босса. Больше боссов - больше этажей: башня кончается на последнем боссе.
export const BOSS_FLOORS: Readonly<Record<number, string>> = {
  5: 'pirate_zombie',
  10: 'squidman',
  15: 'pirate_leader',
  20: 'aztec_leader',
  25: 'maya_leader',
  30: 'nordic_leader',
  35: 'boar_king',
  40: 'shaman_king',
  45: 'devil_leader',
};

export const TOWER_FLOORS = Math.max(...Object.keys(BOSS_FLOORS).map(Number));

// Босс-этаж по счёту, а не по каталогу: кривую сложности можно проверить на всех 45 этажах
export const isBossFloor = (floor: number): boolean => floor > 0 && floor % TOWER_CONFIG.BOSS_EVERY === 0;

// Оттенки «вражеских» героев по кругу этажей, чтобы соперник отличался от героя зрителя
const ENEMY_TINTS = [0xff9a9a, 0x9ad0ff, 0xc9ff9a, 0xe0a0ff] as const;

export type TowerEnemy = {
  kind: 'hero' | 'boss';
  // id героя (assets/heroes/<id>) или босса (assets/bosses/<id>)
  spriteId: string;
  name: string;
  tint: number | null;
  stats: { health: number; attack: number; defense: number; speed: number };
};

const ENEMY_SPEED = 0.9;

// Статы врага зависят только от этажа: «Тук» на этаже 7 не равен Туку зрителя с 50 уровнем
export const enemyStats = (floor: number): TowerEnemy['stats'] => {
  const boss = isBossFloor(floor);
  // Кривая подобрана так, чтобы герой 50 уровня доходил до 45 этажа, а ранние боссы были стеной
  const health = 60 * 1.022 ** floor * (boss ? 1.35 : 1);
  const attack = (8 + 2.2 * floor) * (boss ? 1.4 : 1);
  const defense = (2 + 0.58 * floor) * (boss ? 1.4 : 1);
  return {
    health: Math.round(health),
    attack: Math.round(attack * 100) / 100,
    defense: Math.round(defense * 100) / 100,
    speed: ENEMY_SPEED,
  };
};

export const getEnemy = (floor: number): TowerEnemy => {
  const stats = enemyStats(floor);
  const bossId = BOSS_FLOORS[floor];
  if (bossId) {
    const boss = getBossById(bossId);
    if (!boss) throw new Error(`Босс "${bossId}" этажа ${floor} нет в каталоге`);
    return { kind: 'boss', spriteId: boss.id, name: boss.name, tint: null, stats };
  }
  // Обычные этажи: герои каталога по кругу. Новый герой магазина сам встаёт в ротацию
  const hero = HEROES[(floor - 1) % HEROES.length];
  if (!hero) throw new Error('В каталоге нет героев для соперников башни');
  return { kind: 'hero', spriteId: hero.id, name: hero.name, tint: ENEMY_TINTS[(floor - 1) % ENEMY_TINTS.length] ?? null, stats };
};

export type TowerTurn = {
  by: 'hero' | 'enemy';
  damage: number;
  // Здоровье обеих сторон ПОСЛЕ удара
  heroHp: number;
  enemyHp: number;
  // Прок классовой пассивки на этом ударе (если сработал)
  proc?: PassiveProcKind;
};

export type TowerFight = {
  won: boolean;
  heroMaxHp: number;
  enemyMaxHp: number;
  turns: TowerTurn[];
  // id бонуса, по которому считался бой
  bonus: string;
};

// Урон: атака минус половина защиты цели, не меньше 1. Скорость - сколько ударов в единицу времени
const damageOf = (attack: number, targetDefense: number): number => Math.max(1, Math.round((attack - targetDefense / 2) * 100) / 100);

const MAX_TURNS = 200;

// Разброс урона: каждый удар бьёт на ±10% от расчётного. Среднее то же, поэтому баланс не уплывает
export const DAMAGE_SPREAD = 0.1;
const rollDamage = (damage: number, rng: () => number): number =>
  Math.max(1, Math.round(damage * (1 - DAMAGE_SPREAD + rng() * 2 * DAMAGE_SPREAD) * 100) / 100);

export type BattlePassive = {
  role: HeroRole;
  tier: PassiveTier;
};

export type BattleSide = {
  health: number;
  attack: number;
  defense: number;
  speed: number;
  passive?: BattlePassive;
};

export type Battle = {
  won: boolean;
  // Бой не дошёл до нуля здоровья за MAX_TURNS: башня считает это поражением героя, дуэль решает по остатку
  timedOut: boolean;
  heroMaxHp: number;
  enemyMaxHp: number;
  turns: TowerTurn[];
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

const resolveStrike = (
  attacker: BattleSide,
  defender: BattleSide,
  attackerHp: number,
  rng: () => number,
): { damage: number; proc?: PassiveProcKind; doubleDamage?: number } => {
  const passive = attacker.passive;
  let targetDefense = defender.defense;
  let proc: PassiveProcKind | undefined;

  if (passive?.role === 'mage') {
    const pierce = PASSIVE_COMBAT_1V1.mage.armorPierce[tierIndex(passive.tier)];
    targetDefense = defender.defense * (1 - pierce);
    if (defender.defense > 0) proc = 'pierce';
  }

  let baseDamage = damageOf(attacker.attack, targetDefense);

  if (passive?.role === 'fighter') {
    const missingRatio = attacker.health > 0 ? Math.max(0, 1 - attackerHp / attacker.health) : 0;
    const furyBonus = missingRatio * PASSIVE_COMBAT_1V1.fighter.maxFuryBonus[tierIndex(passive.tier)];
    baseDamage *= 1 + furyBonus;
    if (furyBonus >= PASSIVE_COMBAT_1V1.fighter.visualThreshold) proc = 'fury';
  }

  let damage = rollDamage(baseDamage, rng);

  if (passive?.role === 'assassin') {
    const critChance = PASSIVE_COMBAT_1V1.assassin.critChance[tierIndex(passive.tier)];
    if (rng() < critChance) {
      damage = Math.max(1, round2(damage * PASSIVE_COMBAT_1V1.assassin.critMultiplier));
      proc = 'crit';
    }
  }

  let doubleDamage: number | undefined;
  if (passive?.role === 'ranger') {
    const doubleChance = PASSIVE_COMBAT_1V1.ranger.doubleChance[tierIndex(passive.tier)];
    if (rng() < doubleChance) {
      doubleDamage = rollDamage(baseDamage * PASSIVE_COMBAT_1V1.ranger.doubleMultiplier, rng);
    }
  }

  return {
    damage,
    ...(proc ? { proc } : {}),
    ...(doubleDamage !== undefined ? { doubleDamage } : {}),
  };
};

// Сам бой по готовым статам: им пользуются башня и дуэли, чтобы формулы не разошлись
export const runBattle = (hero: BattleSide, enemy: BattleSide, rng: () => number = Math.random): Battle => {
  let heroHp = hero.health;
  let enemyHp = enemy.health;
  let heroCharge = 0;
  let enemyCharge = 0;
  const turns: TowerTurn[] = [];
  const result = (won: boolean, timedOut: boolean): Battle => ({
    won,
    timedOut,
    heroMaxHp: hero.health,
    enemyMaxHp: enemy.health,
    turns,
  });

  const applyThorns = (by: 'hero' | 'enemy', defender: BattleSide, incomingDamage: number): boolean => {
    if (defender.passive?.role !== 'tank') return false;
    const reflect = PASSIVE_COMBAT_1V1.tank.thornsReflect[tierIndex(defender.passive.tier)];
    const thornsDamage = Math.max(1, round2(incomingDamage * reflect));
    if (by === 'hero') {
      enemyHp = Math.max(0, round2(enemyHp - thornsDamage));
      turns.push({ by: 'hero', damage: thornsDamage, heroHp, enemyHp, proc: 'thorns' });
      return enemyHp <= 0;
    }
    heroHp = Math.max(0, round2(heroHp - thornsDamage));
    turns.push({ by: 'enemy', damage: thornsDamage, heroHp, enemyHp, proc: 'thorns' });
    return heroHp <= 0;
  };

  // Заряд копится со скоростью; кто набрал единицу, бьёт. Герой ходит первым при равенстве
  while (turns.length < MAX_TURNS) {
    heroCharge += hero.speed;
    enemyCharge += enemy.speed;
    while (heroCharge >= 1 || enemyCharge >= 1) {
      if (turns.length >= MAX_TURNS) return result(false, true);
      const heroActs = heroCharge >= 1 && heroCharge >= enemyCharge;
      if (heroActs) {
        heroCharge -= 1;
        const strike = resolveStrike(hero, enemy, heroHp, rng);
        enemyHp = Math.max(0, round2(enemyHp - strike.damage));
        turns.push({
          by: 'hero',
          damage: strike.damage,
          heroHp,
          enemyHp,
          ...(strike.proc ? { proc: strike.proc } : {}),
        });
        if (enemyHp <= 0) return result(true, false);
        if (applyThorns('enemy', enemy, strike.damage)) return result(false, false);
        if (strike.doubleDamage !== undefined && turns.length < MAX_TURNS) {
          enemyHp = Math.max(0, round2(enemyHp - strike.doubleDamage));
          turns.push({ by: 'hero', damage: strike.doubleDamage, heroHp, enemyHp, proc: 'double' });
          if (enemyHp <= 0) return result(true, false);
          if (applyThorns('enemy', enemy, strike.doubleDamage)) return result(false, false);
        }
      } else {
        enemyCharge -= 1;
        const strike = resolveStrike(enemy, hero, enemyHp, rng);
        heroHp = Math.max(0, round2(heroHp - strike.damage));
        turns.push({
          by: 'enemy',
          damage: strike.damage,
          heroHp,
          enemyHp,
          ...(strike.proc ? { proc: strike.proc } : {}),
        });
        if (heroHp <= 0) return result(false, false);
        if (applyThorns('hero', hero, strike.damage)) return result(true, false);
        if (strike.doubleDamage !== undefined && turns.length < MAX_TURNS) {
          heroHp = Math.max(0, round2(heroHp - strike.doubleDamage));
          turns.push({ by: 'enemy', damage: strike.doubleDamage, heroHp, enemyHp, proc: 'double' });
          if (heroHp <= 0) return result(false, false);
          if (applyThorns('hero', hero, strike.doubleDamage)) return result(true, false);
        }
      }
    }
  }
  return result(false, true);
};

export const simulateFight = (
  heroId: string,
  level: number,
  floor: number,
  bonus: TowerBonus = currentBonus(),
  // Источник случайности; тесты и баланс-скрипты подставляют свой, чтобы бой был повторяем
  rng: () => number = Math.random,
): TowerFight => {
  const heroDef = getHeroById(heroId);
  const base: HeroStats = getHeroStats(heroId, level);
  const hero: BattleSide = {
    health: Math.round(base.health * (bonus.hero.health ?? 1)),
    attack: base.attack * (bonus.hero.attack ?? 1),
    defense: base.defense * (bonus.hero.defense ?? 1),
    speed: base.speed * (bonus.hero.speed ?? 1),
    passive: { role: heroDef.role, tier: getPassiveTier(heroDef, level) },
  };
  const raw = enemyStats(floor);
  // Враги башни на этажах 1-45 без пассивок (пассивки врагов планируются во 2-м акте, этажи 46-100)
  const enemy: BattleSide = {
    ...raw,
    health: Math.round(raw.health * (bonus.enemy.health ?? 1)),
    defense: raw.defense * (bonus.enemy.defense ?? 1),
  };
  const battle = runBattle(hero, enemy, rng);
  return { won: battle.won, heroMaxHp: battle.heroMaxHp, enemyMaxHp: battle.enemyMaxHp, turns: battle.turns, bonus: bonus.id };
};

// Награда за первое прохождение этажа (из IDEAS): монеты платятся один раз на зрителя, опыт герою - всегда
export const floorCoins = (floor: number): number => 20 + 8 * floor;
export const floorXp = (floor: number): number => 10 + 3 * floor;
// За поражение героя тоже учат: треть опыта этажа, чтобы упёршийся в босса герой всё же рос
export const lossXp = (floor: number): number => Math.max(1, Math.round(floorXp(floor) / 3));

// Фрукт роста: +1 уровень выбранному герою за монеты, цена растёт с уровнем героя
export const FRUIT_PRICE_PER_LEVEL = 200;
export const fruitPrice = (level: number): number => FRUIT_PRICE_PER_LEVEL * level;

// Сколько опыта до следующего уровня героя. В IDEAS не задано, это допущение (50 на уровень)
export const heroXpToNext = (level: number): number => 50 * level;

export const applyHeroXp = (
  level: number,
  xp: number,
  gain: number,
  maxLevel: number,
): { level: number; xp: number; levelsGained: number } => {
  let nextLevel = level;
  let nextXp = xp + gain;
  while (nextLevel < maxLevel && nextXp >= heroXpToNext(nextLevel)) {
    nextXp -= heroXpToNext(nextLevel);
    nextLevel += 1;
  }
  return { level: nextLevel, xp: nextLevel >= maxLevel ? 0 : nextXp, levelsGained: nextLevel - level };
};

// Попытки сбрасываются раз в сутки по местной дате машины, на которой работает бот
export const dayKey = (date: Date = new Date()): string => {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const attemptsLeft = (used: number, usedDay: string, today: string = dayKey()): number =>
  Math.max(0, TOWER_CONFIG.ATTEMPTS_PER_DAY - (usedDay === today ? used : 0));

// Тайминги проигрывания: одни и те же числа знают и бот (когда писать в чат и пускать следующего),
// и оверлей (сколько играть). Удар и ответная реакция идут встык.
export const TURN_MS = 620;
export const INTRO_MS = 500;
export const fightDurationMs = (turnCount: number): number =>
  INTRO_MS + turnCount * TURN_MS + TOWER_CONFIG.END_PAUSE_MS;

export const heroName = (heroId: string): string => getHeroById(heroId).name;
