// Единая система пассивок героев (Слои А + Б + В):
// - Слой А: 5 классовых боевых пассивок (Башня, Дуэли, Рейд-босс).
// - Слой Б: усиление пассивки на порогах эволюции (Lv 15 -> ступень II, Lv 50 -> ступень III).
// - Слой В: внебоевые бонусы (рыбалка, рулетка, опыт героя, опыт аккаунта, монеты за бои).
// Чистые функции и константы без базы и сети: используются и ботом, и сайтом/оверлеем.
import { getHeroById, type HeroDefinition, type HeroRole } from './heroes';
import type { SiteLocale } from './siteLocale';

export type PassiveTier = 1 | 2 | 3;

export type PassiveProcKind = 'thorns' | 'crit' | 'fury' | 'pierce' | 'double' | 'flash';

export const PASSIVE_PROC_KINDS = ['thorns', 'crit', 'fury', 'pierce', 'double', 'flash'] as const;

export const isPassiveProcKind = (value: unknown): value is PassiveProcKind =>
  typeof value === 'string' && (PASSIVE_PROC_KINDS as readonly string[]).includes(value);

export type NonCombatBonusKind = 'battle-coins' | 'roulette-coins' | 'hero-xp' | 'account-xp' | 'fishing';

type TierTuple = readonly [number, number, number];

export const PASSIVE_COMBAT_1V1 = {
  tank: {
    // Возвращает долю полученного урона обратно атакующему
    thornsReflect: [0.15, 0.2, 0.25] as TierTuple,
  },
  assassin: {
    critChance: [0.15, 0.2, 0.25] as TierTuple,
    critMultiplier: 1.6,
  },
  fighter: {
    // Максимальный бонус урона при приближении HP к 0 (масштабируется линейно от потерянного HP)
    maxFuryBonus: [0.25, 0.35, 0.45] as TierTuple,
    // Порог бонуса, начиная с которого удар помечается проком 'fury' на оверлее
    visualThreshold: 0.1,
  },
  mage: {
    // Игнорируемая доля защиты цели
    armorPierce: [0.4, 0.55, 0.7] as TierTuple,
  },
  ranger: {
    doubleChance: [0.12, 0.17, 0.22] as TierTuple,
    doubleMultiplier: 0.7,
  },
} as const;

export const PASSIVE_COMBAT_RAID = {
  tank: {
    // Бонус урона всему отряду за каждого танка, но не выше auraCap
    auraPerTank: [0.05, 0.065, 0.08] as TierTuple,
    auraCap: 0.15,
  },
  assassin: {
    // Прибавка к базовому шансу крита в рейде (складывается с модификатором Crit Storm)
    critChanceBonus: [0.08, 0.12, 0.16] as TierTuple,
  },
  fighter: {
    // Бонус урона в фазе 1 (<66% HP босса) и фазе 2 (<33% HP босса)
    phase1Bonus: [0.06, 0.1, 0.14] as TierTuple,
    phase2Bonus: [0.14, 0.2, 0.28] as TierTuple,
  },
  mage: {
    // Каждый N-й удар усилен на multiplier
    everyNthHit: [5, 4, 4] as TierTuple,
    multiplier: [1.4, 1.45, 1.6] as TierTuple,
  },
  ranger: {
    doubleChance: [0.12, 0.17, 0.22] as TierTuple,
    doubleMultiplier: 0.7,
  },
} as const;

export const PASSIVE_NON_COMBAT = {
  tank: { kind: 'battle-coins' as NonCombatBonusKind, percent: 10 },
  assassin: { kind: 'roulette-coins' as NonCombatBonusKind, percent: 10 },
  fighter: { kind: 'hero-xp' as NonCombatBonusKind, percent: 15 },
  mage: { kind: 'account-xp' as NonCombatBonusKind, chatChance: 0.15, bonusXpPercent: 10 },
  ranger: { kind: 'fishing' as NonCombatBonusKind, percent: 15 },
} as const;

export const tierIndex = (tier: PassiveTier): 0 | 1 | 2 => (tier - 1) as 0 | 1 | 2;

// Ступень пассивки героя:
// - у эволюционных растёт на порогах эволюции (Lv 15 -> II, Lv 50 -> III);
// - у сабских и модерских (access !== 'all') — по тем же порогам уровня (Lv 15 -> II, Lv 50 -> III);
// - у базовых героев (access === 'all' без эволюций) растёт через Возвышение (★ -> II, ★★ -> III).
export const getPassiveTier = (
  hero: Pick<HeroDefinition, 'evolutions'> & Partial<Pick<HeroDefinition, 'access'>>,
  level = 1,
  ascension = 0,
): PassiveTier => {
  const evolutions = hero.evolutions;
  if (evolutions?.length) {
    let unlocked = 0;
    for (const evo of evolutions) {
      if (level >= evo.minLevel) unlocked += 1;
    }
    if (unlocked >= 2) return 3;
    if (unlocked === 1) return 2;
    return 1;
  }
  if (hero.access && hero.access !== 'all') {
    if (level >= 50) return 3;
    if (level >= 15) return 2;
    return 1;
  }
  if (ascension >= 2) return 3;
  if (ascension >= 1) return 2;
  return 1;
};

export const getHeroPassiveTier = (heroId: string, level = 1, ascension = 0): PassiveTier =>
  getPassiveTier(getHeroById(heroId), level, ascension);

// Суммарная аура танков в рейд-боссе (доля прибавки к урону, например 0.1 = +10%, максимум 0.15)
export const calcTankRaidAura = (
  fighters: readonly { heroId: string; level?: number; ascension?: number }[],
): number => {
  let aura = 0;
  for (const fighter of fighters) {
    const hero = getHeroById(fighter.heroId);
    if (hero.role !== 'tank') continue;
    const tier = getPassiveTier(hero, fighter.level ?? 1, fighter.ascension ?? 0);
    aura += PASSIVE_COMBAT_RAID.tank.auraPerTank[tierIndex(tier)];
    if (aura >= PASSIVE_COMBAT_RAID.tank.auraCap) return PASSIVE_COMBAT_RAID.tank.auraCap;
  }
  return Math.round(aura * 10000) / 10000;
};

const applyPercentBonus = (amount: number, percent: number): number => {
  if (amount <= 0) return amount;
  return Math.max(amount + 1, Math.round(amount * (1 + percent / 100)));
};

// Слой В: +10% монет за победу в Башне и Рейд-боссе (tank)
export const applyBattleCoinsBonus = (heroId: string, coins: number): number => {
  if (coins <= 0 || getHeroById(heroId).role !== 'tank') return coins;
  return applyPercentBonus(coins, PASSIVE_NON_COMBAT.tank.percent);
};

// Слой В: +10% монет в рулетке (assassin, кроме джекпота)
export const applyRouletteCoinsBonus = (heroId: string, coins: number, jackpotWon: boolean): number => {
  if (jackpotWon || coins <= 0 || getHeroById(heroId).role !== 'assassin') return coins;
  return applyPercentBonus(coins, PASSIVE_NON_COMBAT.assassin.percent);
};

// Слой В: +15% опыта герою в Башне и Рейд-боссе (fighter)
export const applyHeroXpBonus = (heroId: string, xp: number): number => {
  if (xp <= 0 || getHeroById(heroId).role !== 'fighter') return xp;
  return applyPercentBonus(xp, PASSIVE_NON_COMBAT.fighter.percent);
};

// Слой В: шанс +1 XP за сообщение в чате (mage)
export const rollChatXpBonus = (heroId: string, rng: () => number = Math.random): number => {
  if (getHeroById(heroId).role !== 'mage') return 0;
  return rng() < PASSIVE_NON_COMBAT.mage.chatChance ? 1 : 0;
};

// Слой В: +10% бонусного XP аккаунта (рыбалка, рулетка, рейд-босс, стрик — mage)
export const applyBonusXpPassive = (heroId: string, xp: number): number => {
  if (xp <= 0 || getHeroById(heroId).role !== 'mage') return xp;
  return applyPercentBonus(xp, PASSIVE_NON_COMBAT.mage.bonusXpPercent);
};

// Слой В: +15% монет/XP с улова на рыбалке (ranger)
export const applyFishingBonus = (heroId: string, amount: number): number => {
  if (amount <= 0 || getHeroById(heroId).role !== 'ranger') return amount;
  return applyPercentBonus(amount, PASSIVE_NON_COMBAT.ranger.percent);
};

export type RolePassiveDescription = {
  name: Record<SiteLocale, string>;
  /** Короткое описание эффекта для 1v1 (Башня и Дуэли) на указанной ступени */
  combat1v1: (tier: PassiveTier, locale: SiteLocale) => string;
  /** Короткое описание эффекта для Рейд-босса на указанной ступени */
  combatRaid: (tier: PassiveTier, locale: SiteLocale) => string;
  /** Короткое описание внебоевого бонуса */
  nonCombat: Record<SiteLocale, string>;
  /** Сверхкороткие подписи для компактной карточки героя */
  short1v1: (tier: PassiveTier, locale: SiteLocale) => string;
  shortRaid: (tier: PassiveTier, locale: SiteLocale) => string;
  shortNonCombat: Record<SiteLocale, string>;
};

const pct = (value: number): string => `${Math.round(value * 100)}%`;
const pct1 = (value: number): string => {
  const raw = Math.round(value * 1000) / 10;
  return `${Number.isInteger(raw) ? raw : raw.toFixed(1)}%`;
};

export const ROLE_PASSIVES: Record<HeroRole, RolePassiveDescription> = {
  tank: {
    name: { ru: 'Оплот', en: 'Bulwark', uk: 'Оплот' },
    combat1v1: (tier, locale) => {
      const reflect = pct(PASSIVE_COMBAT_1V1.tank.thornsReflect[tierIndex(tier)]);
      if (locale === 'ru') return `Шипы: отражает ${reflect} полученного урона`;
      if (locale === 'uk') return `Шипи: відбиває ${reflect} отриманої шкоди`;
      return `Thorns: reflects ${reflect} of damage taken`;
    },
    combatRaid: (tier, locale) => {
      const aura = pct1(PASSIVE_COMBAT_RAID.tank.auraPerTank[tierIndex(tier)]);
      const cap = pct(PASSIVE_COMBAT_RAID.tank.auraCap);
      if (locale === 'ru') return `Аура отряда: +${aura} урона всем (макс. +${cap})`;
      if (locale === 'uk') return `Аура загону: +${aura} шкоди всім (макс. +${cap})`;
      return `Squad aura: +${aura} squad DMG (cap +${cap})`;
    },
    nonCombat: {
      ru: '+10% монет в Башне и Рейд-боссе',
      en: '+10% coins in Tower & Raid Boss',
      uk: '+10% монет у Вежі та Рейд-босі',
    },
    short1v1: (tier, locale) => {
      const reflect = pct(PASSIVE_COMBAT_1V1.tank.thornsReflect[tierIndex(tier)]);
      if (locale === 'ru') return `Шипы ${reflect}`;
      if (locale === 'uk') return `Шипи ${reflect}`;
      return `Thorns ${reflect}`;
    },
    shortRaid: (tier, locale) => {
      const aura = pct1(PASSIVE_COMBAT_RAID.tank.auraPerTank[tierIndex(tier)]);
      if (locale === 'ru') return `Аура +${aura} отряду`;
      if (locale === 'uk') return `Аура +${aura} загону`;
      return `Aura +${aura} squad`;
    },
    shortNonCombat: {
      ru: '+10% монет в боях',
      en: '+10% battle coins',
      uk: '+10% монет у боях',
    },
  },
  assassin: {
    name: { ru: 'Критический удар', en: 'Lethal Edge', uk: 'Критичний удар' },
    combat1v1: (tier, locale) => {
      const chance = pct(PASSIVE_COMBAT_1V1.assassin.critChance[tierIndex(tier)]);
      const mult = PASSIVE_COMBAT_1V1.assassin.critMultiplier;
      if (locale === 'ru') return `Крит: ${chance} шанс нанести ×${mult} урона`;
      if (locale === 'uk') return `Крит: ${chance} шанс завдати ×${mult} шкоди`;
      return `Crit: ${chance} chance to deal ×${mult} DMG`;
    },
    combatRaid: (tier, locale) => {
      const bonus = pct(PASSIVE_COMBAT_RAID.assassin.critChanceBonus[tierIndex(tier)]);
      if (locale === 'ru') return `+${bonus} к шансу крита`;
      if (locale === 'uk') return `+${bonus} до шансу криту`;
      return `+${bonus} crit chance`;
    },
    nonCombat: {
      ru: '+10% монет в рулетке (кроме джекпота)',
      en: '+10% roulette coins (excl. jackpot)',
      uk: '+10% монет у рулетці (крім джекпоту)',
    },
    short1v1: (tier, locale) => {
      const chance = pct(PASSIVE_COMBAT_1V1.assassin.critChance[tierIndex(tier)]);
      const mult = PASSIVE_COMBAT_1V1.assassin.critMultiplier;
      if (locale === 'ru') return `Крит ${chance} (×${mult})`;
      if (locale === 'uk') return `Крит ${chance} (×${mult})`;
      return `Crit ${chance} (×${mult})`;
    },
    shortRaid: (tier, locale) => {
      const bonus = pct(PASSIVE_COMBAT_RAID.assassin.critChanceBonus[tierIndex(tier)]);
      if (locale === 'ru') return `+${bonus} к криту`;
      if (locale === 'uk') return `+${bonus} до криту`;
      return `+${bonus} crit`;
    },
    shortNonCombat: {
      ru: '+10% в рулетке',
      en: '+10% roulette',
      uk: '+10% у рулетці',
    },
  },
  fighter: {
    name: { ru: 'Ярость', en: 'Bloodlust', uk: 'Лють' },
    combat1v1: (tier, locale) => {
      const max = pct(PASSIVE_COMBAT_1V1.fighter.maxFuryBonus[tierIndex(tier)]);
      if (locale === 'ru') return `Ярость: до +${max} урона по мере потери HP`;
      if (locale === 'uk') return `Лють: до +${max} шкоди в міру втрати HP`;
      return `Fury: up to +${max} DMG as HP drops`;
    },
    combatRaid: (tier, locale) => {
      const p1 = pct(PASSIVE_COMBAT_RAID.fighter.phase1Bonus[tierIndex(tier)]);
      const p2 = pct(PASSIVE_COMBAT_RAID.fighter.phase2Bonus[tierIndex(tier)]);
      if (locale === 'ru') return `+${p1} / +${p2} урона на 2-й и 3-й фазах босса`;
      if (locale === 'uk') return `+${p1} / +${p2} шкоди на 2-й і 3-й фазах боса`;
      return `+${p1} / +${p2} DMG in boss phases 2 & 3`;
    },
    nonCombat: {
      ru: '+15% опыта герою в Башне и Рейд-боссе',
      en: '+15% hero XP in Tower & Raid Boss',
      uk: '+15% досвіду герою у Вежі та Рейд-босі',
    },
    short1v1: (tier, locale) => {
      const max = pct(PASSIVE_COMBAT_1V1.fighter.maxFuryBonus[tierIndex(tier)]);
      if (locale === 'ru') return `До +${max} урона`;
      if (locale === 'uk') return `До +${max} шкоди`;
      return `Up to +${max} DMG`;
    },
    shortRaid: (tier, locale) => {
      const p1 = pct(PASSIVE_COMBAT_RAID.fighter.phase1Bonus[tierIndex(tier)]);
      const p2 = pct(PASSIVE_COMBAT_RAID.fighter.phase2Bonus[tierIndex(tier)]);
      if (locale === 'ru') return `+${p1} / +${p2} по фазам`;
      if (locale === 'uk') return `+${p1} / +${p2} по фазах`;
      return `+${p1} / +${p2} phases`;
    },
    shortNonCombat: {
      ru: '+15% XP герою',
      en: '+15% hero XP',
      uk: '+15% XP герою',
    },
  },
  mage: {
    name: { ru: 'Арканный импульс', en: 'Arcane Surge', uk: 'Арканний імпульс' },
    combat1v1: (tier, locale) => {
      const pierce = pct(PASSIVE_COMBAT_1V1.mage.armorPierce[tierIndex(tier)]);
      if (locale === 'ru') return `Пробитие: игнорирует ${pierce} брони врага`;
      if (locale === 'uk') return `Пробиття: ігнорує ${pierce} броні ворога`;
      return `Pierce: ignores ${pierce} enemy DEF`;
    },
    combatRaid: (tier, locale) => {
      const n = PASSIVE_COMBAT_RAID.mage.everyNthHit[tierIndex(tier)];
      const mult = PASSIVE_COMBAT_RAID.mage.multiplier[tierIndex(tier)];
      if (locale === 'ru') return `Вспышка: каждый ${n}-й удар бьёт ×${mult}`;
      if (locale === 'uk') return `Спалах: кожен ${n}-й удар бʼє ×${mult}`;
      return `Flash: every ${n}th hit deals ×${mult} DMG`;
    },
    nonCombat: {
      ru: '+15% шанс +1 XP за чат и +10% бонусного XP',
      en: '+15% chance for +1 chat XP & +10% bonus XP',
      uk: '+15% шанс +1 XP за чат і +10% бонусного XP',
    },
    short1v1: (tier, locale) => {
      const pierce = pct(PASSIVE_COMBAT_1V1.mage.armorPierce[tierIndex(tier)]);
      if (locale === 'ru') return `Пробитие ${pierce}`;
      if (locale === 'uk') return `Пробиття ${pierce}`;
      return `Pierce ${pierce}`;
    },
    shortRaid: (tier, locale) => {
      const n = PASSIVE_COMBAT_RAID.mage.everyNthHit[tierIndex(tier)];
      const mult = PASSIVE_COMBAT_RAID.mage.multiplier[tierIndex(tier)];
      if (locale === 'ru') return `${n}-й удар ×${mult}`;
      if (locale === 'uk') return `${n}-й удар ×${mult}`;
      return `Every ${n}th ×${mult}`;
    },
    shortNonCombat: {
      ru: '+XP за чат и бонусы',
      en: '+chat & bonus XP',
      uk: '+XP за чат і бонуси',
    },
  },
  ranger: {
    name: { ru: 'Двойной выстрел', en: 'Double Shot', uk: 'Подвійний постріл' },
    combat1v1: (tier, locale) => {
      const chance = pct(PASSIVE_COMBAT_1V1.ranger.doubleChance[tierIndex(tier)]);
      const mult = pct(PASSIVE_COMBAT_1V1.ranger.doubleMultiplier);
      if (locale === 'ru') return `${chance} шанс второго выстрела (${mult} урона)`;
      if (locale === 'uk') return `${chance} шанс другого пострілу (${mult} шкоди)`;
      return `${chance} chance for a 2nd shot (${mult} DMG)`;
    },
    combatRaid: (tier, locale) => {
      const chance = pct(PASSIVE_COMBAT_RAID.ranger.doubleChance[tierIndex(tier)]);
      const mult = pct(PASSIVE_COMBAT_RAID.ranger.doubleMultiplier);
      if (locale === 'ru') return `${chance} шанс второго выстрела (${mult} урона)`;
      if (locale === 'uk') return `${chance} шанс другого пострілу (${mult} шкоди)`;
      return `${chance} chance for a 2nd shot (${mult} DMG)`;
    },
    nonCombat: {
      ru: '+15% монет и XP на рыбалке',
      en: '+15% coins & XP from fishing',
      uk: '+15% монет і XP на риболовлі',
    },
    short1v1: (tier, locale) => {
      const chance = pct(PASSIVE_COMBAT_1V1.ranger.doubleChance[tierIndex(tier)]);
      if (locale === 'ru') return `2-й выстрел ${chance}`;
      if (locale === 'uk') return `2-й постріл ${chance}`;
      return `2nd shot ${chance}`;
    },
    shortRaid: (tier, locale) => {
      const chance = pct(PASSIVE_COMBAT_RAID.ranger.doubleChance[tierIndex(tier)]);
      if (locale === 'ru') return `2-й выстрел ${chance}`;
      if (locale === 'uk') return `2-й постріл ${chance}`;
      return `2nd shot ${chance}`;
    },
    shortNonCombat: {
      ru: '+15% на рыбалке',
      en: '+15% fishing',
      uk: '+15% на риболовлі',
    },
  },
};

export const formatPassiveTierLabel = (tier: PassiveTier): string =>
  tier === 3 ? 'III' : tier === 2 ? 'II' : 'I';
