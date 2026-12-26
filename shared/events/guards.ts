import { isKnownHeroId, isValidHeroSkinKey } from '../heroes';
import { isReactionCategoryId, isReactionIntensity } from '../reactions';
import { LANGS } from '../i18n';
import { LOTTERY_CONFIG, LOTTERY_ENTRIES_MAX } from '../lottery';
import { PIVO_TIER_THRESHOLDS } from '../pivo';
import type { ChatMessagePayload, ChatReactionPayload, HeroChangedPayload, HeroXpGainPayload } from './chat';
import type {
  FollowPayload,
  RaidPayload,
  RewardRedeemPayload,
  SubPayload,
  BitsPayload,
  WatchStreakPayload,
  FishingChestPayload,
  UserLevelUpPayload,
  AchievementUnlockedPayload,
  AddVipPayload,
  GoldenBeerPayload,
} from './alerts';
import type {
  ShopShowPayload,
  LeaderboardEntryPayload,
  LeaderboardShowPayload,
  ProfileShowPayload,
} from './cards';
import type {
  LotteryWinnerPayload,
  LotteryDrawPayload,
  LotteryParticipantsPayload,
  LotteryTicketPayload,
  RouletteSpinResultPayload,
  JackpotPayload,
  PendingInvitePayload,
  TowerFightPayload,
} from './games';
import { FOLLOW_GOAL_DESCRIPTION_MAX } from '../followers';
export { isCounterOrNull, isCounterPayload } from '../counter';
export { isTaskOrNull, isTaskPayload } from '../task';
import type { FollowGoalPayload, StreamStatePayload, XpBoostPayload, TimerPayload } from './stream';
import { TIMER_COLORS, TIMER_TITLE_MAX } from './stream';

const TIMER_COLOR_LIST: readonly unknown[] = TIMER_COLORS;

const PIVO_TIER_COUNT = PIVO_TIER_THRESHOLDS.length;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 64;

const isInt = (value: unknown, min: number, max = 1_000_000_000): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

export const isStreamStatePayload = (value: unknown): value is StreamStatePayload =>
  isRecord(value) &&
  isInt(value.lvl, 1) &&
  isInt(value.newXp, 0) &&
  isInt(value.startXp, 0) &&
  isInt(value.maxXp, 1) &&
  value.maxXp > value.startXp;

export const isXpBoostPayload = (value: unknown): value is XpBoostPayload =>
  isRecord(value) &&
  isInt(value.multiplier, 2, 100) &&
  isInt(value.expiresAt, 0, Number.MAX_SAFE_INTEGER);

// `null` — «буста нет»: так проверяется и строка из эмулятора, и ответ базы
export const isXpBoostOrNull = (value: unknown): value is XpBoostPayload | null =>
  value === null || isXpBoostPayload(value);

export const isTimerPayload = (value: unknown): value is TimerPayload =>
  isRecord(value) &&
  typeof value.title === 'string' &&
  value.title.length > 0 &&
  value.title.length <= TIMER_TITLE_MAX &&
  TIMER_COLOR_LIST.includes(value.color) &&
  isInt(value.endsAt, 0, Number.MAX_SAFE_INTEGER) &&
  (value.pausedLeftMs === undefined || isInt(value.pausedLeftMs, 1, Number.MAX_SAFE_INTEGER));

export const isFollowGoalPayload = (value: unknown): value is NonNullable<FollowGoalPayload> =>
  isRecord(value) &&
  isNonEmptyString(value.id) &&
  typeof value.description === 'string' &&
  value.description.length <= FOLLOW_GOAL_DESCRIPTION_MAX &&
  isInt(value.currentAmount, 0) &&
  isInt(value.targetAmount, 1) &&
  typeof value.achieved === 'boolean';

export const isFollowGoalOrNull = (value: unknown): value is FollowGoalPayload =>
  value === null || isFollowGoalPayload(value);

const ANNOUNCE_COLORS: readonly string[] = ['blue', 'green', 'orange', 'purple'];
const CHAT_FLAGS = [
  'isMod',
  'isFollower',
  'isFounder',
  'isSubscriber',
  'isVip',
  'isPermanentVip',
  'isBroadcaster',
  'isBot',
  'isHighlight',
  'isAction',
] as const;

const isStringArray = (value: unknown, maxLength: number): value is string[] =>
  Array.isArray(value) &&
  value.length <= maxLength &&
  value.every((item) => typeof item === 'string');

// Проверка для эмулятора: настоящие сообщения бот строит сам и сюда не передаёт
export const isChatMessagePayload = (value: unknown): value is ChatMessagePayload => {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.userId)) return false;
  if (!isNonEmptyString(value.username) || !isNonEmptyString(value.displayName)) return false;
  if (typeof value.color !== 'string' || value.color.length > 16) return false;
  if (typeof value.text !== 'string' || value.text.length > 500) return false;
  if (!isStringArray(value.badges, 10) || !isInt(value.userLvl, 1)) return false;
  // timestamp — миллисекунды (Date.now()), они не помещаются в общий лимит isInt
  if (!isInt(value.timestamp, 0, Number.MAX_SAFE_INTEGER)) return false;
  if (!CHAT_FLAGS.every((flag) => typeof value[flag] === 'boolean')) return false;
  if (
    !isRecord(value.emotes) ||
    !Object.values(value.emotes).every((positions) => isStringArray(positions, 50))
  ) {
    return false;
  }
  if (value.isAnnouncement !== undefined && typeof value.isAnnouncement !== 'boolean') return false;
  if (value.announceColor !== undefined && !ANNOUNCE_COLORS.includes(String(value.announceColor)))
    return false;
  if (value.watchStreak !== undefined) {
    if (
      !isRecord(value.watchStreak) ||
      !isInt(value.watchStreak.value, 1) ||
      !isInt(value.watchStreak.reward, 0)
    ) {
      return false;
    }
  }
  if (value.hero !== undefined) {
    if (
      !isRecord(value.hero) ||
      typeof value.hero.heroId !== 'string' ||
      !isKnownHeroId(value.hero.heroId) ||
      (value.hero.skin !== undefined && (typeof value.hero.skin !== 'string' || !isValidHeroSkinKey(value.hero.skin)))
    ) {
      return false;
    }
  }
  return true;
};

export const isHeroChangedPayload = (value: unknown): value is HeroChangedPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  typeof value.heroId === 'string' &&
  isKnownHeroId(value.heroId) &&
  (value.skin === undefined || (typeof value.skin === 'string' && isValidHeroSkinKey(value.skin)));

export const isHeroXpGainPayload = (value: unknown): value is HeroXpGainPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isInt(value.amount, 1, 10_000) &&
  (value.bonus === undefined || typeof value.bonus === 'boolean');

export const isChatReactionPayload = (value: unknown): value is ChatReactionPayload =>
  isRecord(value) &&
  isNonEmptyString(value.id) &&
  isReactionCategoryId(value.category) &&
  isNonEmptyString(value.emoteId) &&
  isNonEmptyString(value.emoteName) &&
  isReactionIntensity(value.intensity) &&
  isInt(value.uniqueUsers, 1, 10_000) &&
  isInt(value.timestamp, 0, Number.MAX_SAFE_INTEGER);

export const isFollowPayload = (value: unknown): value is FollowPayload =>
  isRecord(value) && isNonEmptyString(value.userId) && isNonEmptyString(value.username);

export const isRaidPayload = (value: unknown): value is RaidPayload =>
  isRecord(value) &&
  isNonEmptyString(value.raiderId) &&
  isNonEmptyString(value.raiderName) &&
  isInt(value.viewers, 0);

export const isRewardRedeemPayload = (value: unknown): value is RewardRedeemPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isNonEmptyString(value.rewardTitle) &&
  isNonEmptyString(value.redemptionId) &&
  (value.rewardId === undefined || isNonEmptyString(value.rewardId));

export const isBitsPayload = (value: unknown): value is BitsPayload =>
  isRecord(value) &&
  (value.username === null || isNonEmptyString(value.username)) &&
  isInt(value.bits, 1);

export const isWatchStreakPayload = (value: unknown): value is WatchStreakPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isInt(value.streakValue, 1) &&
  isInt(value.xpAwarded, 0) &&
  isInt(value.coinsAwarded, 0) &&
  typeof value.isRepeat === 'boolean';

const SUB_TIERS: readonly unknown[] = ['1000', '2000', '3000'];

export const isSubPayload = (value: unknown): value is SubPayload => {
  if (!isRecord(value) || !SUB_TIERS.includes(value.tier)) return false;
  if (value.kind === 'gift') {
    return (value.username === null || isNonEmptyString(value.username)) && isInt(value.amount, 1);
  }
  if (!isNonEmptyString(value.userId) || !isNonEmptyString(value.username)) return false;
  return value.kind === 'new' || (value.kind === 'resub' && isInt(value.months, 1));
};

const KNOWN_LANGS: readonly unknown[] = LANGS;

export const isUserLevelUpPayload = (value: unknown): value is UserLevelUpPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isInt(value.newLevel, 1, 10_000) &&
  isInt(value.fromLevel, 1, 10_000) &&
  isInt(value.xp, 0) &&
  (value.heroLevel === undefined || isInt(value.heroLevel, 1, 1000)) &&
  (value.heroId === undefined || (typeof value.heroId === 'string' && isKnownHeroId(value.heroId)));

export const isAchievementUnlockedPayload = (value: unknown): value is AchievementUnlockedPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isNonEmptyString(value.category) &&
  isInt(value.level, 1, 100) &&
  isInt(value.fromLevel, 0, 100) &&
  isInt(value.rarity, 1, 5) &&
  isInt(value.value, 0);

export const isFishingChestPayload = (value: unknown): value is FishingChestPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isInt(value.coinAmount, 1) &&
  KNOWN_LANGS.includes(value.lang);

export const isAddVipPayload = (value: unknown): value is AddVipPayload =>
  isRecord(value) && isNonEmptyString(value.userId) && isNonEmptyString(value.username);

export const isGoldenBeerPayload = (value: unknown): value is GoldenBeerPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isInt(value.goldenBeers, 1) &&
  isInt(value.tier, 1, PIVO_TIER_COUNT) &&
  typeof value.isNewTier === 'boolean';

const isLotteryWinner = (value: unknown): value is LotteryWinnerPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  typeof value.returning === 'boolean';

const isNameList = (value: unknown, max: number): value is string[] =>
  Array.isArray(value) && value.length <= max && value.every(isNonEmptyString);

export const isLotteryDrawPayload = (value: unknown): value is LotteryDrawPayload =>
  isRecord(value) &&
  isNonEmptyString(value.id) &&
  KNOWN_LANGS.includes(value.lang) &&
  isInt(value.total, 1) &&
  isNameList(value.entries, LOTTERY_ENTRIES_MAX) &&
  Array.isArray(value.winners) &&
  value.winners.length >= 1 &&
  value.winners.length <= LOTTERY_CONFIG.WINNERS_COUNT &&
  value.winners.length <= value.total &&
  value.winners.every(isLotteryWinner);

export const isLotteryParticipantsPayload = (value: unknown): value is LotteryParticipantsPayload =>
  isRecord(value) &&
  KNOWN_LANGS.includes(value.lang) &&
  isInt(value.total, 1) &&
  isNameList(value.names, LOTTERY_ENTRIES_MAX) &&
  value.names.length <= value.total;

export const isLotteryTicketPayload = (value: unknown): value is LotteryTicketPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  KNOWN_LANGS.includes(value.lang);

const PRIZE_TYPES: readonly unknown[] = ['empty', 'coins', 'xp', 'jackpot'];

export const isRouletteSpinPayload = (value: unknown): value is RouletteSpinResultPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  PRIZE_TYPES.includes(value.prizeType) &&
  isInt(value.coinAmount, 0) &&
  isInt(value.xpAmount, 0) &&
  value.jackpotWon === (value.prizeType === 'jackpot') &&
  isInt(value.jackpotTotalAfter, 0);

export const isJackpotPayload = (value: unknown): value is JackpotPayload =>
  isRecord(value) && isInt(value.jackpotTotal, 0);

export const isProfileShowPayload = (value: unknown): value is ProfileShowPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isNonEmptyString(value.displayName) &&
  isNonEmptyString(value.color) &&
  isInt(value.lvl, 1) &&
  isInt(value.xp, 0) &&
  isInt(value.startXp, 0) &&
  isInt(value.maxXp, 1) &&
  value.maxXp > value.startXp &&
  isInt(value.coins, 0) &&
  (value.heroId === null || isNonEmptyString(value.heroId)) &&
  (value.heroLevel === null || isInt(value.heroLevel, 1, 1000)) &&
  (value.heroAscension === undefined || isInt(value.heroAscension, 0, 2)) &&
  (value.heroXp === undefined || value.heroXp === null || isInt(value.heroXp, 0)) &&
  (value.bestStreak === null || isInt(value.bestStreak, 0)) &&
  isInt(value.goldenBeers, 0) &&
  typeof value.isBroadcaster === 'boolean' &&
  typeof value.isMod === 'boolean' &&
  typeof value.isFounder === 'boolean' &&
  typeof value.isSubscriber === 'boolean' &&
  typeof value.isVip === 'boolean' &&
  typeof value.isPermanentVip === 'boolean' &&
  typeof value.isLuckyVip === 'boolean' &&
  typeof value.isFollower === 'boolean' &&
  isInt(value.earned, 0) &&
  (value.duel === undefined ||
    (isRecord(value.duel) &&
      (value.duel.title === null || isNonEmptyString(value.duel.title)) &&
      isInt(value.duel.wins, 0) &&
      isInt(value.duel.botBestStreak, 0))) &&
  (value.towerConqueror === undefined || typeof value.towerConqueror === 'boolean') &&
  Array.isArray(value.badges) &&
  value.badges.length <= 8 &&
  value.badges.every(
    (badge) =>
      isRecord(badge) &&
      isNonEmptyString(badge.category) &&
      isInt(badge.level, 1) &&
      isInt(badge.rarity, 1, 5) &&
      isInt(badge.value, 0),
  );

const isLeaderboardEntry = (value: unknown): value is LeaderboardEntryPayload =>
  isRecord(value) &&
  isInt(value.rank, 1) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.username) &&
  isInt(value.lvl, 1) &&
  isInt(value.xp, 0);

export const isLeaderboardShowPayload = (value: unknown): value is LeaderboardShowPayload =>
  isRecord(value) &&
  isNonEmptyString(value.requesterId) &&
  isNonEmptyString(value.requesterName) &&
  Array.isArray(value.entries) &&
  value.entries.length <= 10 &&
  value.entries.every(isLeaderboardEntry) &&
  (value.you === null || isLeaderboardEntry(value.you));

export const isShopShowPayload = (value: unknown): value is ShopShowPayload =>
  isRecord(value) &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.displayName) &&
  isInt(value.coins, 0) &&
  Array.isArray(value.ownedHeroIds) &&
  value.ownedHeroIds.length <= 64 &&
  value.ownedHeroIds.every((id) => typeof id === 'string' && isKnownHeroId(id)) &&
  (value.activeHeroId === null ||
    (typeof value.activeHeroId === 'string' && isKnownHeroId(value.activeHeroId))) &&
  isNonEmptyString(value.prefix);

// Проверка рейд-босса из эмулятора: сколько придуманных бойцов выйдет на арену (босс при 1 уйдёт)
export const RAID_BOSS_TEST_FIGHTERS_MAX = 300;
export type RaidBossTestPayload = { fighters: number };
export const isRaidBossTestPayload = (value: unknown): value is RaidBossTestPayload =>
  isRecord(value) && isInt(value.fighters, 1, RAID_BOSS_TEST_FIGHTERS_MAX);

export const isPendingInvitePayload = (value: unknown): value is NonNullable<PendingInvitePayload> =>
  isRecord(value) &&
  isInt(value.id, 1) &&
  (value.kind === 'duel' || value.kind === 'tower-party') &&
  isNonEmptyString(value.from) &&
  isNonEmptyString(value.to) &&
  isInt(value.expiresAt, 0, Number.MAX_SAFE_INTEGER) &&
  isInt(value.durationMs, 1000, 600_000) &&
  isNonEmptyString(value.command) &&
  (value.floor === undefined || isInt(value.floor, 1, 1000));

export const isPendingInviteOrNull = (value: unknown): value is PendingInvitePayload =>
  value === null || isPendingInvitePayload(value);

export const isTowerFightPayload = (value: unknown): value is TowerFightPayload =>
  isRecord(value) &&
  isInt(value.id, 1) &&
  (value.mode === undefined || value.mode === 'duel' || value.mode === 'bot' || value.mode === 'party') &&
  isNonEmptyString(value.userId) &&
  isNonEmptyString(value.displayName) &&
  typeof value.heroId === 'string' &&
  isKnownHeroId(value.heroId) &&
  (value.heroSkin === undefined || (typeof value.heroSkin === 'string' && isValidHeroSkinKey(value.heroSkin))) &&
  (value.heroAscension === undefined || isInt(value.heroAscension, 0, 2)) &&
  isInt(value.level, 1, 1000) &&
  isInt(value.floor, 0, 1000) &&
  typeof value.won === 'boolean' &&
  (value.firstConquer === undefined || typeof value.firstConquer === 'boolean') &&
  isRecord(value.hero) &&
  isNonEmptyString(value.hero.name) &&
  isInt(value.hero.maxHp, 1) &&
  (value.helper === undefined ||
    (isRecord(value.helper) &&
      isNonEmptyString(value.helper.name) &&
      typeof value.helper.heroId === 'string' &&
      isKnownHeroId(value.helper.heroId) &&
      typeof value.helper.spriteId === 'string' &&
      isValidHeroSkinKey(value.helper.spriteId) &&
      isInt(value.helper.level, 1, 1000) &&
      (value.helper.ascension === undefined || isInt(value.helper.ascension, 0, 2)) &&
      isInt(value.helper.maxHp, 1) &&
      (value.helper.tint === null || isInt(value.helper.tint, 0, 0xffffff)) &&
      (value.helper.isBot === undefined || typeof value.helper.isBot === 'boolean'))) &&
  isRecord(value.enemy) &&
  (value.enemy.kind === 'hero' || value.enemy.kind === 'boss') &&
  isNonEmptyString(value.enemy.spriteId) &&
  isNonEmptyString(value.enemy.name) &&
  isInt(value.enemy.maxHp, 1) &&
  (value.enemy.ascension === undefined || isInt(value.enemy.ascension, 0, 2)) &&
  Array.isArray(value.turns) &&
  typeof value.bonus === 'string' &&
  Array.isArray(value.queued);
