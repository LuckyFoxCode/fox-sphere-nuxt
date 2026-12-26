// Ачивки не хранятся: каталог лежит в achievements.json, а ступень считается из счётчиков зрителя
// (Viewer.spinsCount и goldenBeers, WatchStreak, CoinHistory). Бот, оверлей, админка и будущий сайт
// берут отсюда одно и то же, поэтому пороги правятся в одном месте, а выдавать ничего не нужно.
import catalog from './achievements.json';
import { HEROES } from './heroes';
import { BOSS_FLOORS } from './tower';

export type AchievementCounter =
  | 'spins'
  | 'jackpots'
  | 'prize500'
  | 'prize1000'
  | 'bestStreak'
  | 'goldenBeers'
  | 'towerFloor'
  | 'towerBosses'
  | 'heroLevel'
  | 'towerHeroes'
  | 'towerHelps'
  | 'duelWins'
  | 'botWins'
  | 'botBestStreak'
  | 'duelStrongerWins'
  | 'duelsPlayed'
  | 'bossFights'
  | 'bossWins'
  | 'bossFirstBloods'
  | 'bossLastHits'
  | 'bossMvps'
  | 'bossSummons'
  | 'bossCrits'
  | 'bossSmallWins';

export type AchievementCounters = Record<AchievementCounter, number>;

// Какие записи CoinHistory считать: приз ровно 500 или 1000 бывает только у сегментов coins500 и
// coins1000 рулетки (рыбалка столько не даёт), джекпот пишется своей причиной
export const ACHIEVEMENT_COIN_RECORDS = {
  jackpots: { reason: 'JACKPOT' },
  prize500: { reason: 'SPIN_PRIZE', amount: 500 },
  prize1000: { reason: 'SPIN_PRIZE', amount: 1000 },
} as const;

export interface AchievementCategory {
  id: string;
  title: string;
  unit: string;
  counter: AchievementCounter;
  /** Значение счётчика, с которого берётся ступень 1, 2, 3 и так далее */
  thresholds: readonly number[];
  /** Чем меньше, тем реже категория: при равной ступени она идёт в профиле первой */
  priority: number;
  /** Отряд: ступень N берётся, когда `heroes` разных героев дошли до этажа `floor`; счётчик - номер ступени */
  requirements?: readonly { heroes: number; floor: number }[];
  /** Готовая картинка вместо SVG-иконки; `{level}` и `{threshold}` подставляются */
  art?: string;
}

export const ACHIEVEMENT_CATEGORIES: readonly AchievementCategory[] = catalog.categories as AchievementCategory[];

/**
 * Сколько ступеней категории достижимо сейчас. У отряда ступень требует N разных героев, а героев
 * в магазине столько, сколько есть: лишние ступени появляются сами, когда герой добавляется в каталог.
 */
export const visibleLevels = (category: AchievementCategory, heroCount: number = HEROES.length): number =>
  category.requirements
    ? category.requirements.filter((tier) => tier.heroes <= heroCount).length
    : category.thresholds.length;

/** Подпись ступени отряда: «3 героя до этажа 20»; null у обычных категорий */
export const requirementLabel = (category: AchievementCategory, level: number): string | null => {
  const tier = category.requirements?.[level - 1];
  return tier ? `героев: ${tier.heroes}, этаж ${tier.floor}` : null;
};

/** Ступеней редкости пять: у категорий с большим числом порогов (стрик) они делятся поровну */
export const ACHIEVEMENT_RARITY_STEPS = 5;

/** Сколько значков показывает карточка профиля */
export const PROFILE_BADGE_SLOTS = 4;

export interface EarnedAchievement {
  category: string;
  /** 1..thresholds.length */
  level: number;
  /** 1..5: по ней выбираются значки профиля и цвет рамки */
  rarity: number;
  /** Значение счётчика */
  value: number;
}

// 0 — порог первой ступени ещё не взят
export const achievementLevel = (thresholds: readonly number[], value: number): number => {
  let level = 0;
  for (const threshold of thresholds) {
    if (value < threshold) break;
    level += 1;
  }
  return level;
};

export const achievementRarity = (level: number, levels: number): number =>
  Math.min(ACHIEVEMENT_RARITY_STEPS, Math.ceil((level * ACHIEVEMENT_RARITY_STEPS) / levels));

export const resolveAchievements = (counters: AchievementCounters): EarnedAchievement[] =>
  ACHIEVEMENT_CATEGORIES.flatMap((category) => {
    const value = counters[category.counter];
    const level = achievementLevel(category.thresholds, value);
    if (level === 0) return [];
    return [{ category: category.id, level, rarity: achievementRarity(level, category.thresholds.length), value }];
  });

const priorityOf = (id: string): number =>
  ACHIEVEMENT_CATEGORIES.find((category) => category.id === id)?.priority ?? Number.MAX_SAFE_INTEGER;

/** Самые редкие: выше ступень, при равной — более редкая категория */
export const pickProfileBadges = (earned: readonly EarnedAchievement[], slots = PROFILE_BADGE_SLOTS): EarnedAchievement[] =>
  [...earned]
    .sort((a, b) => b.rarity - a.rarity || priorityOf(a.category) - priorityOf(b.category))
    .slice(0, slots);

export const findCategory = (id: string): AchievementCategory | undefined =>
  ACHIEVEMENT_CATEGORIES.find((category) => category.id === id);

/** Картинка категории, если она готовая; null — рисуется SVG-иконка */
export const achievementArtPath = (category: AchievementCategory, level: number): string | null =>
  category.art
    ? category.art
        .replace('{level}', String(level))
        .replace('{threshold}', String(category.thresholds[level - 1] ?? ''))
    : null;

// Ступень отряда: самая высокая, для которой хватает героев, дошедших до нужного этажа. Берётся из
// towerFloor каждого героя, поэтому уже пройденные этажи засчитываются без миграции.
const squadLevel = (heroes: readonly { towerFloor: number }[]): number => {
  const tiers = ACHIEVEMENT_CATEGORIES.find((category) => category.counter === 'towerHeroes')?.requirements ?? [];
  let level = 0;
  tiers.forEach((tier, index) => {
    if (heroes.filter((hero) => hero.towerFloor >= tier.floor).length >= tier.heroes) level = index + 1;
  });
  return level;
};

// Счётчики башни из полей зрителя и его героев: `towerBest` - самый высокий оплаченный этаж, то есть
// максимум среди героев; боссов убито столько, сколько их этажей не выше него
export const towerCounters = (
  towerBest: number,
  heroes: readonly { level: number; towerFloor: number }[],
  towerHelps = 0,
): Pick<AchievementCounters, 'towerFloor' | 'towerBosses' | 'heroLevel' | 'towerHeroes' | 'towerHelps'> => ({
  towerFloor: towerBest,
  towerBosses: Object.keys(BOSS_FLOORS).filter((floor) => Number(floor) <= towerBest).length,
  heroLevel: Math.max(1, ...heroes.map((hero) => hero.level)),
  towerHeroes: squadLevel(heroes),
  towerHelps,
});

/** Категории, у которых уже есть свой алерт (стрик и золотое пиво): второго «ачивка получена» для них не шлём */
export const ACHIEVEMENTS_WITH_OWN_ALERT: readonly string[] = ['watch-streak', 'golden-beer'];

export interface UnlockedAchievement extends EarnedAchievement {
  /** Ступень до действия; 0 — категория открылась впервые */
  fromLevel: number;
}

/**
 * Что открылось между двумя снимками счётчиков. Прыжок через несколько ступеней даёт одну запись
 * (самую высокую), чтобы очередь алертов не заполнялась одним спином.
 */
export const newAchievements = (before: AchievementCounters, after: AchievementCounters): UnlockedAchievement[] =>
  ACHIEVEMENT_CATEGORIES.flatMap((category) => {
    if (ACHIEVEMENTS_WITH_OWN_ALERT.includes(category.id)) return [];
    const fromLevel = achievementLevel(category.thresholds, before[category.counter]);
    const level = achievementLevel(category.thresholds, after[category.counter]);
    if (level <= fromLevel) return [];
    return [
      {
        category: category.id,
        level,
        fromLevel,
        rarity: achievementRarity(level, category.thresholds.length),
        value: after[category.counter],
      },
    ];
  }).sort((a, b) => a.rarity - b.rarity);

// Счётчики дуэлей лежат прямо в Viewer: поля из shared/duel.ts и prisma/schema.prisma
export type DuelCounterFields = {
  duelWins: number;
  botWins: number;
  botBestStreak: number;
  duelStrongerWins: number;
  duelsPlayed: number;
};

export const duelCounters = (viewer: DuelCounterFields): Pick<AchievementCounters, keyof DuelCounterFields> => ({
  duelWins: viewer.duelWins,
  botWins: viewer.botWins,
  botBestStreak: viewer.botBestStreak,
  duelStrongerWins: viewer.duelStrongerWins,
  duelsPlayed: viewer.duelsPlayed,
});

// Счётчики рейд-босса лежат прямо в Viewer: поля из prisma/schema.prisma, прибавляются в конце боя
export type BossCounterFields = {
  bossFights: number;
  bossWins: number;
  bossFirstBloods: number;
  bossLastHits: number;
  bossMvps: number;
  bossSummons: number;
  bossCrits: number;
  bossSmallWins: number;
};

export const bossCounters = (viewer: BossCounterFields): Pick<AchievementCounters, keyof BossCounterFields> => ({
  bossFights: viewer.bossFights,
  bossWins: viewer.bossWins,
  bossFirstBloods: viewer.bossFirstBloods,
  bossLastHits: viewer.bossLastHits,
  bossMvps: viewer.bossMvps,
  bossSummons: viewer.bossSummons,
  bossCrits: viewer.bossCrits,
  bossSmallWins: viewer.bossSmallWins,
});

/** Самые редкие из открывшихся ачивок: на экран после боя идёт не больше `limit`, остальные видны в профиле */
export const rarestUnlocked = <T extends { rarity: number }>(unlocked: readonly T[], limit: number): T[] =>
  [...unlocked].sort((a, b) => b.rarity - a.rarity).slice(0, limit);
