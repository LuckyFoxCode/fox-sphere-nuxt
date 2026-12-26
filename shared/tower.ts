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
  // 1-й акт: этажи 1..45 (базовый пул, без пассивок у врагов); 2-й акт: 46..100 (эволюционные враги с пассивками)
  ACT1_FLOORS: 45,
  ACT2_TIER3_FROM: 76,
  // Награды за первое покорение 100-го этажа и конвертация сгоревшего XP на Lv 50
  FINAL_FLOOR_COINS: 2000,
  FINAL_FLOOR_ACCOUNT_XP: 200,
  MAX_LEVEL_XP_SHARE: 0.25,
  // Пауза после последнего удара, пока играет падение и показывается итог
  END_PAUSE_MS: 1700,
  // Праздничная пауза при первом покорении 100-го этажа (баннер + полноэкранное конфетти)
  CONQUER_PAUSE_MS: 4200,
  // Тот же бой вызывает следующий через эту паузу
  GAP_MS: 600,
} as const;

export const TOWER_CONQUEROR_TITLE = 'Tower Conqueror';

// Босс этажа: этаж -> id босса. Больше боссов - больше этажей: башня кончается на последнем боссе.
export const BOSS_FLOORS: Readonly<Record<number, string>> = {
  // 1-й акт (этажи 1–45): 9 обычных боссов
  5: 'pirate_zombie',
  10: 'squidman',
  15: 'pirate_leader',
  20: 'aztec_leader',
  25: 'maya_leader',
  30: 'nordic_leader',
  35: 'boar_king',
  40: 'shaman_king',
  45: 'devil_leader',
  // 2-й акт (этажи 46–100): 2-й круг усиленных боссов, мини-финал на 95 и кошмарный Devil Leader на 100
  50: 'pirate_zombie',
  55: 'squidman',
  60: 'pirate_leader',
  65: 'aztec_leader',
  70: 'maya_leader',
  75: 'nordic_leader',
  80: 'boar_king',
  85: 'shaman_king',
  90: 'devil_leader',
  95: 'nordic_leader',
  100: 'devil_leader',
};

export const TOWER_FLOORS = Math.max(...Object.keys(BOSS_FLOORS).map(Number));

// Босс-этаж по счёту, а не по каталогу: кривую сложности можно проверить на всех этажах
export const isBossFloor = (floor: number): boolean => floor > 0 && floor % TOWER_CONFIG.BOSS_EVERY === 0;
export const isAct2Floor = (floor: number): boolean => floor > TOWER_CONFIG.ACT1_FLOORS;
export const isTowerConqueror = (towerBest: number): boolean => towerBest >= TOWER_FLOORS;

// Пулы врагов: в 1-м акте — 12 героев без эволюций (базовые + сабские + ролевые), во 2-м — 12 эволюционных
const ACT1_HERO_POOL = HEROES.filter((hero) => !hero.evolutions?.length);
const ACT2_HERO_POOL = HEROES.filter((hero) => Boolean(hero.evolutions?.length));

// Оттенки «вражеских» героев по кругу этажей, чтобы соперник отличался от героя зрителя
const ENEMY_TINTS = [0xff9a9a, 0x9ad0ff, 0xc9ff9a, 0xe0a0ff] as const;

export type TowerEnemy = {
  kind: 'hero' | 'boss';
  // id героя (assets/heroes/<id>, включая скины эволюции `<id>/lv15` и `<id>/lv50`) или босса (assets/bosses/<id>)
  spriteId: string;
  name: string;
  tint: number | null;
  stats: { health: number; attack: number; defense: number; speed: number };
  // Классовая пассивка врага (только во 2-м акте у эволюционных врагов)
  passive?: BattlePassive;
};

const ENEMY_SPEED = 0.9;

// Статы врага зависят только от этажа: «Тук» на этаже 7 не равен Туку зрителя с 50 уровнем.
// 1-й акт (1..45) сохраняет исходную формулу без изменений; 2-й акт (46..100) плавно растёт под Lv 50 + пассивки II/III.
export const enemyStats = (floor: number): TowerEnemy['stats'] => {
  const boss = isBossFloor(floor);
  if (floor <= TOWER_CONFIG.ACT1_FLOORS) {
    const health = 60 * 1.022 ** floor * (boss ? 1.35 : 1);
    const attack = (8 + 2.2 * floor) * (boss ? 1.4 : 1);
    const defense = (2 + 0.58 * floor) * (boss ? 1.4 : 1);
    return {
      health: Math.round(health),
      attack: Math.round(attack * 100) / 100,
      defense: Math.round(defense * 100) / 100,
      speed: ENEMY_SPEED,
    };
  }

  // 2-й акт: считаем от базы 45-го этажа и масштабируем так, чтобы базовый Lv 50 упирался в 55-65,
  // редкий Lv 50 доходил до 80-90, а эпический / сабский / возвышенный Lv 50 мог взять 100-й этаж
  const step = floor - TOWER_CONFIG.ACT1_FLOORS; // 1..55
  const baseHealth45 = 60 * 1.022 ** TOWER_CONFIG.ACT1_FLOORS; // ~160
  const baseAttack45 = 8 + 2.2 * TOWER_CONFIG.ACT1_FLOORS; // 107
  const baseDefense45 = 2 + 0.58 * TOWER_CONFIG.ACT1_FLOORS; // 28.1

  const isFinal = floor === TOWER_FLOORS;
  const isMiniFinal = floor === TOWER_FLOORS - TOWER_CONFIG.BOSS_EVERY;
  const bossHpMult = isFinal ? 1.53 : isMiniFinal ? 1.44 : boss ? 1.36 : 1;
  const bossAtkMult = isFinal ? 1.45 : isMiniFinal ? 1.42 : boss ? 1.39 : 1;
  const bossDefMult = isFinal ? 1.45 : isMiniFinal ? 1.42 : boss ? 1.39 : 1;

  const health = (baseHealth45 + step * 4.1 + step * step * 0.015) * bossHpMult;
  const attack = (baseAttack45 + step * 0.34) * bossAtkMult;
  const defense = (baseDefense45 + step * 0.28) * bossDefMult;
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
    const name =
      floor === TOWER_FLOORS
        ? `Nightmare ${boss.name}`
        : isAct2Floor(floor)
          ? `Elite ${boss.name}`
          : boss.name;
    return { kind: 'boss', spriteId: boss.id, name, tint: null, stats };
  }

  if (isAct2Floor(floor)) {
    const pool = ACT2_HERO_POOL.length > 0 ? ACT2_HERO_POOL : HEROES;
    const index = floor - TOWER_CONFIG.ACT1_FLOORS - 1;
    const hero = pool[index % pool.length];
    if (!hero) throw new Error('В каталоге нет героев для соперников башни');
    const isTier3 = floor >= TOWER_CONFIG.ACT2_TIER3_FROM;
    const suffix = isTier3 ? 'lv50' : 'lv15';
    const tier: PassiveTier = isTier3 ? 3 : 2;
    return {
      kind: 'hero',
      spriteId: `${hero.id}/${suffix}`,
      name: hero.name,
      tint: ENEMY_TINTS[index % ENEMY_TINTS.length] ?? null,
      stats,
      passive: { role: hero.role, tier },
    };
  }

  // Обычные этажи 1-го акта: 12 базовых/ролевых героев по кругу
  const pool = ACT1_HERO_POOL.length > 0 ? ACT1_HERO_POOL : HEROES;
  const hero = pool[(floor - 1) % pool.length];
  if (!hero) throw new Error('В каталоге нет героев для соперников башни');
  return {
    kind: 'hero',
    spriteId: hero.id,
    name: hero.name,
    tint: ENEMY_TINTS[(floor - 1) % ENEMY_TINTS.length] ?? null,
    stats,
  };
};

export type TowerTurn = {
  by: 'hero' | 'helper' | 'enemy';
  damage: number;
  // Здоровье сторон ПОСЛЕ удара
  heroHp: number;
  enemyHp: number;
  // Поля 2v1 кооп-пати (не заданы в 1v1)
  helperHp?: number;
  target?: 'hero' | 'helper' | 'both';
  helperDamage?: number;
  aoe?: boolean;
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

export const resolveStrike = (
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
  ascension = 0,
): TowerFight => {
  const heroDef = getHeroById(heroId);
  const base: HeroStats = getHeroStats(heroId, level, ascension);
  const hero: BattleSide = {
    health: Math.round(base.health * (bonus.hero.health ?? 1)),
    attack: base.attack * (bonus.hero.attack ?? 1),
    defense: base.defense * (bonus.hero.defense ?? 1),
    speed: base.speed * (bonus.hero.speed ?? 1),
    passive: { role: heroDef.role, tier: getPassiveTier(heroDef, level, ascension) },
  };
  const enemyDef = getEnemy(floor);
  const raw = enemyDef.stats;
  const enemy: BattleSide = {
    ...raw,
    health: Math.round(raw.health * (bonus.enemy.health ?? 1)),
    defense: raw.defense * (bonus.enemy.defense ?? 1),
    ...(enemyDef.passive ? { passive: enemyDef.passive } : {}),
  };
  const battle = runBattle(hero, enemy, rng);
  return { won: battle.won, heroMaxHp: battle.heroMaxHp, enemyMaxHp: battle.enemyMaxHp, turns: battle.turns, bonus: bonus.id };
};

// Награда за первое прохождение этажа: монеты платятся один раз на зрителя, опыт герою - всегда.
// За 100-й этаж — финальный куш (2000 монет) вместо линейной формулы.
export const floorCoins = (floor: number): number =>
  floor === TOWER_FLOORS ? TOWER_CONFIG.FINAL_FLOOR_COINS : 20 + 8 * floor;
export const floorXp = (floor: number): number => 10 + 3 * floor;
// За поражение героя тоже учат: треть опыта этажа, чтобы упёршийся в босса герой всё же рос
export const lossXp = (floor: number): number => Math.max(1, Math.round(floorXp(floor) / 3));

// Конвертация «сгоревшего» опыта героя на максимальном уровне (Lv 50) в XP аккаунта зрителя
export const overflowAccountXp = (heroXp: number, isMaxLevel: boolean): number => {
  if (!isMaxLevel || heroXp <= 0) return 0;
  return Math.max(1, Math.round(heroXp * TOWER_CONFIG.MAX_LEVEL_XP_SHARE));
};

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
export const fightDurationMs = (turnCount: number, firstConquer = false): number =>
  INTRO_MS + turnCount * TURN_MS + (firstConquer ? TOWER_CONFIG.CONQUER_PAUSE_MS : TOWER_CONFIG.END_PAUSE_MS);

export const heroName = (heroId: string): string => getHeroById(heroId).name;
