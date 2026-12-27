// Профиль и коллекция героев зрителя для Twitch Extension.
// Требует проверенный Twitch JWT с `user_id` (после Share ID); отдаёт строго отобранные поля без twitchId и истории монет.
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_COIN_RECORDS,
  achievementArtPath,
  achievementLevel,
  achievementRarity,
  bossCounters,
  duelCounters,
  findCategory,
  pickProfileBadges,
  resolveAchievements,
  towerCounters,
  visibleLevels,
} from '../../../shared/achievements';
import type { ExtAchievementItem, ExtMeResponse, ExtViewerHero } from '../../../shared/extension';
import {
  canAccessHero,
  canHeroAscend,
  DEFAULT_HERO_ID,
  getHeroById,
  getHeroStats,
  getReleasedHeroes,
  getUnlockedSkinTiers,
  isRoleGrantedHero,
  nextAscensionCost,
  normalizeAscension,
  resolveHeroSkinKey,
  type HeroAccessContext,
  type HeroDefinition,
} from '../../../shared/heroes';
import { getPassiveTier } from '../../../shared/passives';
import { getRankConfigByLevel, getRankIconTier } from '../../../shared/titles';
import { fruitPrice, heroXpToNext } from '../../../shared/tower';
import { getLevelRange } from '../../../shared/xp';

const toViewerHero = (
  def: HeroDefinition,
  row: { level: number; xp: number; skinTier: number | null; ascension: number; towerFloor: number },
  isActive: boolean,
  accessible: boolean,
): ExtViewerHero => {
  const ascension = normalizeAscension(row.ascension);
  const canAscend = canHeroAscend(def);
  return {
    heroId: def.id,
    name: def.name,
    role: def.role,
    access: def.access,
    level: row.level,
    maxLevel: def.maxLevel,
    xp: row.xp,
    xpToNext: row.level >= def.maxLevel ? 0 : heroXpToNext(row.level),
    isActive,
    skinTier: row.skinTier,
    skin: resolveHeroSkinKey(def.id, row.level, row.skinTier),
    unlockedSkinTiers: getUnlockedSkinTiers(def, row.level),
    ascension,
    canAscend,
    nextAscensionPrice: canAscend ? nextAscensionCost(ascension) : null,
    fruitPrice: row.level >= def.maxLevel ? null : fruitPrice(row.level),
    towerFloor: row.towerFloor,
    stats: getHeroStats(def.id, row.level, ascension),
    passiveTier: getPassiveTier(def, row.level, ascension),
    accessible,
  };
};

export default defineEventHandler(async (event): Promise<ExtMeResponse> => {
  setHeader(event, 'cache-control', 'no-store');
  const user = requireTwitchExtUser(event);

  const [viewer, releases] = await Promise.all([
    prisma.viewer.findUnique({
      where: { twitchId: user.userId },
      include: {
        heroes: { orderBy: { createdAt: 'asc' } },
        coinHistory: { select: { reason: true, amount: true } },
        watchStreaks: { select: { streakValue: true } },
      },
    }),
    getHeroReleases(),
  ]);

  if (!viewer) {
    return { registered: false, viewer: null };
  }

  const streamerId = process.env.TWITCH_USER_ID ?? '';
  const botId = process.env.TWITCH_BOT_ID ?? '';
  const isBroadcaster = user.isBroadcaster || (streamerId !== '' && viewer.twitchId === streamerId);
  const isBot = botId !== '' && viewer.twitchId === botId && botId !== streamerId;
  const access: HeroAccessContext = {
    isBroadcaster,
    isSubscriber: viewer.isSubscriber,
    isMod: viewer.isMod,
    isBot,
  };

  // Определяем активного героя (если у активного истекла роль — откатываемся на базового, не трогая БД)
  const rawActive = viewer.heroes.find((h) => h.isActive);
  let activeHeroId = DEFAULT_HERO_ID;
  if (rawActive && canAccessHero(getHeroById(rawActive.heroId), access)) {
    activeHeroId = rawActive.heroId;
  }

  const heroesById = new Map(viewer.heroes.map((row) => [row.heroId, row]));
  const heroes: ExtViewerHero[] = [];
  const seen = new Set<string>();

  for (const row of viewer.heroes) {
    const def = getHeroById(row.heroId);
    seen.add(def.id);
    heroes.push(toViewerHero(def, row, def.id === activeHeroId, canAccessHero(def, access)));
  }

  // Базовый герой всегда доступен зрителю, даже если строка ещё не создана
  if (!seen.has(DEFAULT_HERO_ID)) {
    const def = getHeroById(DEFAULT_HERO_ID);
    seen.add(def.id);
    heroes.unshift(
      toViewerHero(def, { level: 1, xp: 0, skinTier: null, ascension: 0, towerFloor: 0 }, activeHeroId === def.id, true),
    );
  }

  // Доступные по текущей роли/подписке герои тоже показываем сразу, чтобы зритель мог надеть их в один клик
  for (const def of getReleasedHeroes(releases)) {
    if (seen.has(def.id)) continue;
    if (isRoleGrantedHero(def) && canAccessHero(def, access)) {
      seen.add(def.id);
      heroes.push(
        toViewerHero(def, { level: 1, xp: 0, skinTier: null, ascension: 0, towerFloor: 0 }, false, true),
      );
    }
  }

  const activeEntry = heroes.find((h) => h.heroId === activeHeroId) ?? heroes[0]!;
  const ownedHeroIds = Array.from(new Set([DEFAULT_HERO_ID, ...heroesById.keys()]));

  const countCoin = (key: keyof typeof ACHIEVEMENT_COIN_RECORDS) => {
    const filter: { reason: string; amount?: number } = ACHIEVEMENT_COIN_RECORDS[key];
    return viewer.coinHistory.filter(
      (rec) => rec.reason === filter.reason && (filter.amount === undefined || rec.amount === filter.amount),
    ).length;
  };
  const bestStreak = Math.max(0, ...viewer.watchStreaks.map((s) => s.streakValue));
  const counters = {
    spins: viewer.spinsCount,
    jackpots: countCoin('jackpots'),
    prize500: countCoin('prize500'),
    prize1000: countCoin('prize1000'),
    bestStreak,
    goldenBeers: viewer.goldenBeers,
    ...towerCounters(viewer.towerBest, viewer.heroes, viewer.towerHelps),
    ...duelCounters(viewer),
    ...bossCounters(viewer),
  };
  const toArtKey = (path: string | null): string | null =>
    path ? path.replace(/^\/assets\/achievements\//, '').replace(/\.webp$/i, '') : null;

  const earned = resolveAchievements(counters);
  const top = pickProfileBadges(earned, 4).map((item) => ({
    category: item.category,
    title: findCategory(item.category)?.title ?? item.category,
    level: item.level,
    rarity: item.rarity,
    value: item.value,
  }));
  const items: ExtAchievementItem[] = ACHIEVEMENT_CATEGORIES.map((category) => {
    const value = counters[category.counter];
    const level = achievementLevel(category.thresholds, value);
    const levels = category.thresholds.length;
    const reachable = visibleLevels(category);
    const shown = Math.max(level, 1);
    const nextReq = level < reachable ? (category.requirements?.[level] ?? null) : null;
    return {
      id: category.id,
      title: category.title,
      unit: category.unit,
      level,
      maxLevel: reachable,
      rarity: achievementRarity(shown, levels),
      value,
      next: level < reachable ? (category.thresholds[level] ?? null) : null,
      squad: Boolean(category.requirements),
      nextReq: nextReq ? { heroes: nextReq.heroes, floor: nextReq.floor } : null,
      artKey: toArtKey(achievementArtPath(category, shown)),
    };
  });

  const { startXp, maxXp } = getLevelRange(viewer.lvl);
  const rankConfig = getRankConfigByLevel(viewer.lvl, isBroadcaster, isBot);
  const avatar = await avatarFor(viewer.twitchId);

  return {
    registered: true,
    viewer: {
      username: viewer.username,
      avatar,
      coins: viewer.coins,
      lvl: viewer.lvl,
      xp: viewer.xp,
      xpStart: startXp,
      xpNext: maxXp,
      rank: {
        title: rankConfig.rankTitle,
        gradient: rankConfig.gradient,
        tier: rankConfig.tier,
        iconTier: getRankIconTier(rankConfig.tier),
      },
      isBroadcaster,
      isSubscriber: viewer.isSubscriber,
      isMod: viewer.isMod,
      isFounder: viewer.isFounder,
      isVip: viewer.isPermanentVip || viewer.isLuckyVip,
      activeHeroId: activeEntry.heroId,
      activeHeroSkin: activeEntry.skin,
      heroes,
      ownedHeroIds,
      stats: {
        towerBest: viewer.towerBest,
        duelWins: viewer.duelWins,
        duelLosses: viewer.duelLosses,
        botWins: viewer.botWins,
        botBestStreak: viewer.botBestStreak,
        bossFights: viewer.bossFights,
        bossWins: viewer.bossWins,
        spinsCount: viewer.spinsCount,
        bestStreak,
      },
      achievements: {
        earnedCount: earned.length,
        totalCount: ACHIEVEMENT_CATEGORIES.length,
        top,
        items,
      },
    },
  };
});
