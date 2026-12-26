import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENTS_WITH_OWN_ALERT,
  PROFILE_BADGE_SLOTS,
  achievementArtPath,
  achievementLevel,
  achievementRarity,
  findCategory,
  newAchievements,
  pickProfileBadges,
  requirementLabel,
  resolveAchievements,
  towerCounters,
  visibleLevels,
  duelCounters,
  bossCounters,
  rarestUnlocked,
  type AchievementCounters,
  type EarnedAchievement,
} from '../../shared/achievements';

const zero: AchievementCounters = {
  spins: 0,
  jackpots: 0,
  prize500: 0,
  prize1000: 0,
  bestStreak: 0,
  goldenBeers: 0,
  towerFloor: 0,
  towerBosses: 0,
  heroLevel: 0,
  towerHeroes: 0,
  towerHelps: 0,
  duelWins: 0,
  botWins: 0,
  botBestStreak: 0,
  duelStrongerWins: 0,
  duelsPlayed: 0,
  bossFights: 0,
  bossWins: 0,
  bossFirstBloods: 0,
  bossLastHits: 0,
  bossMvps: 0,
  bossSummons: 0,
  bossCrits: 0,
  bossSmallWins: 0,
};
const withCounters = (patch: Partial<AchievementCounters>): AchievementCounters => ({ ...zero, ...patch });

describe('каталог ачивок', () => {
  it('id категорий не повторяются, пороги растут, приоритеты разные', () => {
    expect(new Set(ACHIEVEMENT_CATEGORIES.map((c) => c.id)).size).toBe(ACHIEVEMENT_CATEGORIES.length);
    expect(new Set(ACHIEVEMENT_CATEGORIES.map((c) => c.priority)).size).toBe(ACHIEVEMENT_CATEGORIES.length);
    for (const category of ACHIEVEMENT_CATEGORIES) {
      const sorted = [...category.thresholds].sort((a, b) => a - b);
      expect(category.thresholds).toEqual(sorted);
      expect(new Set(category.thresholds).size).toBe(category.thresholds.length);
    }
  });

  it('у категорий со своим алертом есть запись в каталоге', () => {
    for (const id of ACHIEVEMENTS_WITH_OWN_ALERT) expect(findCategory(id)).toBeDefined();
  });

  it('findCategory не находит чужую категорию', () => {
    expect(findCategory('jackpot')?.counter).toBe('jackpots');
    expect(findCategory('нет такой')).toBeUndefined();
  });
});

describe('ступени и редкость', () => {
  it('achievementLevel: ниже первого порога 0, на пороге берёт ступень', () => {
    expect(achievementLevel([1, 5, 10], 0)).toBe(0);
    expect(achievementLevel([1, 5, 10], 1)).toBe(1);
    expect(achievementLevel([1, 5, 10], 4)).toBe(1);
    expect(achievementLevel([1, 5, 10], 5)).toBe(2);
    expect(achievementLevel([1, 5, 10], 999)).toBe(3);
  });

  it('achievementRarity делит ступени поровну на пять', () => {
    expect(achievementRarity(1, 5)).toBe(1);
    expect(achievementRarity(5, 5)).toBe(5);
    expect(achievementRarity(1, 11)).toBe(1);
    expect(achievementRarity(6, 11)).toBe(3);
    expect(achievementRarity(11, 11)).toBe(5);
    expect(achievementRarity(6, 6)).toBe(5);
  });

  it('resolveAchievements: пустые счётчики ничего не дают', () => {
    expect(resolveAchievements(zero)).toEqual([]);
  });

  it('resolveAchievements: джекпот три раза — третья ступень', () => {
    const earned = resolveAchievements(withCounters({ jackpots: 3 }));
    expect(earned).toEqual([{ category: 'jackpot', level: 3, rarity: 3, value: 3 }]);
  });
});

describe('значки профиля', () => {
  const earned = (category: string, rarity: number): EarnedAchievement => ({ category, level: rarity, rarity, value: 1 });

  it('сначала более редкие, при равенстве — категория с меньшим приоритетом', () => {
    const picked = pickProfileBadges([earned('spins', 3), earned('jackpot', 3), earned('prize500', 5)]);
    expect(picked.map((b) => b.category)).toEqual(['prize500', 'jackpot', 'spins']);
  });

  it('берёт не больше слотов и не меняет исходный список', () => {
    const list = ACHIEVEMENT_CATEGORIES.map((c) => earned(c.id, 1));
    const copy = [...list];
    expect(pickProfileBadges(list)).toHaveLength(PROFILE_BADGE_SLOTS);
    expect(pickProfileBadges(list, 2)).toHaveLength(2);
    expect(list).toEqual(copy);
  });

  it('неизвестная категория идёт последней', () => {
    const picked = pickProfileBadges([earned('чужая', 2), earned('jackpot', 2)]);
    expect(picked.map((b) => b.category)).toEqual(['jackpot', 'чужая']);
  });
});

describe('новые ачивки', () => {
  it('ничего не изменилось — ничего не открылось', () => {
    expect(newAchievements(zero, zero)).toEqual([]);
  });

  it('прыжок через несколько ступеней — одна запись с самой высокой', () => {
    const result = newAchievements(zero, withCounters({ jackpots: 5 }));
    expect(result).toEqual([{ category: 'jackpot', level: 4, fromLevel: 0, rarity: 4, value: 5 }]);
  });

  it('открывается только следующая ступень, а не уже взятые', () => {
    const result = newAchievements(withCounters({ jackpots: 1 }), withCounters({ jackpots: 2 }));
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ category: 'jackpot', level: 2, fromLevel: 1 });
  });

  it('стрик и золотое пиво свой алерт имеют, здесь их нет', () => {
    expect(newAchievements(zero, withCounters({ bestStreak: 100, goldenBeers: 13 }))).toEqual([]);
  });

  it('несколько категорий идут от менее редкой к более редкой', () => {
    const result = newAchievements(zero, withCounters({ jackpots: 7, prize500: 1 }));
    expect(result.map((r) => r.category)).toEqual(['prize500', 'jackpot']);
  });

  it('счётчик не упал — это не открытие', () => {
    expect(newAchievements(withCounters({ jackpots: 3 }), withCounters({ jackpots: 1 }))).toEqual([]);
  });
});

describe('отряд башни и подписи', () => {
  const squad = ACHIEVEMENT_CATEGORIES.find((c) => c.requirements)!;
  const jackpot = findCategory('jackpot')!;

  it('visibleLevels: у обычной категории все пороги', () => {
    expect(visibleLevels(jackpot)).toBe(jackpot.thresholds.length);
  });

  it('visibleLevels: ступени отряда открываются по числу героев в каталоге', () => {
    expect(visibleLevels(squad, 0)).toBe(0);
    expect(visibleLevels(squad, 1)).toBe(1);
    expect(visibleLevels(squad, 2)).toBe(2);
    expect(visibleLevels(squad, 1000)).toBe(squad.requirements!.length);
  });

  it('requirementLabel: подпись у отряда, null у обычных и за пределами', () => {
    expect(requirementLabel(squad, 1)).toBe('героев: 1, этаж 5');
    expect(requirementLabel(squad, 99)).toBeNull();
    expect(requirementLabel(jackpot, 1)).toBeNull();
  });

  it('achievementArtPath подставляет порог и ступень, без картинки даёт null', () => {
    const streak = findCategory('watch-streak')!;
    expect(achievementArtPath(streak, 2)).toBe('/assets/achievements/watch-streak/streak-5.webp');
    expect(achievementArtPath(findCategory('golden-beer')!, 3)).toBe('/assets/achievements/pivo/tier-3.webp');
    expect(achievementArtPath(jackpot, 1)).toBeNull();
  });
});

describe('towerCounters', () => {
  it('боссов столько, сколько их этажей не выше лучшего', () => {
    expect(towerCounters(0, []).towerBosses).toBe(0);
    expect(towerCounters(4, []).towerBosses).toBe(0);
    expect(towerCounters(5, []).towerBosses).toBe(1);
    expect(towerCounters(12, []).towerBosses).toBe(2);
    expect(towerCounters(45, []).towerBosses).toBe(9);
  });

  it('уровень героя — максимум, но не меньше первого', () => {
    expect(towerCounters(0, []).heroLevel).toBe(1);
    expect(towerCounters(0, [{ level: 7, towerFloor: 0 }, { level: 12, towerFloor: 0 }]).heroLevel).toBe(12);
  });

  it('ступень отряда: нужны N разных героев на нужном этаже', () => {
    expect(towerCounters(0, []).towerHeroes).toBe(0);
    expect(towerCounters(5, [{ level: 1, towerFloor: 5 }]).towerHeroes).toBe(1);
    expect(towerCounters(10, [{ level: 1, towerFloor: 10 }]).towerHeroes).toBe(1);
    const two = [{ level: 1, towerFloor: 10 }, { level: 1, towerFloor: 10 }];
    expect(towerCounters(10, two).towerHeroes).toBe(2);
  });

  it('этаж башни берётся как есть', () => {
    expect(towerCounters(17, []).towerFloor).toBe(17);
  });
});

describe('ачивки дуэлей', () => {
  it('счётчики берутся из полей зрителя', () => {
    const fields = { duelWins: 7, botWins: 3, botBestStreak: 5, duelStrongerWins: 2, duelsPlayed: 11 };
    expect(duelCounters(fields)).toEqual(fields);
  });

  it('ступени растут вместе со счётчиком', () => {
    const wins = withCounters({ duelWins: 10, botBestStreak: 3 });
    const earned = Object.fromEntries(newAchievements(zero, wins).map((item) => [item.category, item.level]));
    expect(earned['duel-wins']).toBe(3);
    expect(earned['bot-streak']).toBe(1);
  });
});

describe('ачивки рейд-босса', () => {
  it('bossCounters переносит поля зрителя как есть', () => {
    const fields = {
      bossFights: 7,
      bossWins: 4,
      bossFirstBloods: 2,
      bossLastHits: 1,
      bossMvps: 3,
      bossSummons: 1,
      bossCrits: 55,
      bossSmallWins: 2,
    };
    expect(bossCounters(fields)).toEqual(fields);
  });

  it('у каждого счётчика босса есть категория', () => {
    const counters = Object.keys(bossCounters({ ...zero })).sort();
    const used = ACHIEVEMENT_CATEGORIES.filter((c) => c.id.startsWith('boss-')).map((c) => c.counter).sort();
    expect(used).toEqual(counters);
  });

  it('первый бой открывает ступени участника, победы и первого вступившего', () => {
    const opened = newAchievements(zero, withCounters({ bossFights: 1, bossWins: 1, bossFirstBloods: 1 }));
    expect(opened.map((entry) => entry.category).sort()).toEqual(['boss-fights', 'boss-first', 'boss-wins']);
  });

  it('rarestUnlocked берёт самые редкие, остальные отбрасывает', () => {
    const picked = rarestUnlocked(
      [{ rarity: 1 }, { rarity: 4 }, { rarity: 2 }, { rarity: 5 }],
      2,
    );
    expect(picked.map((entry) => entry.rarity)).toEqual([5, 4]);
    expect(rarestUnlocked([{ rarity: 3 }], 2)).toEqual([{ rarity: 3 }]);
    expect(rarestUnlocked([], 2)).toEqual([]);
  });
});
