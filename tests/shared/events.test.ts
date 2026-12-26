import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SOCKET_PORT,
  TIMER_TITLE_MAX,
  isAddVipPayload,
  isBitsPayload,
  isChatMessagePayload,
  isFishingChestPayload,
  isFollowGoalOrNull,
  isFollowGoalPayload,
  isFollowPayload,
  isGoldenBeerPayload,
  isHeroChangedPayload,
  isJackpotPayload,
  isLeaderboardShowPayload,
  isLotteryDrawPayload,
  isLotteryParticipantsPayload,
  isLotteryTicketPayload,
  isProfileShowPayload,
  isRaidPayload,
  isRaidBossTestPayload,
  isRewardRedeemPayload,
  isRouletteSpinPayload,
  isShopShowPayload,
  isStreamStatePayload,
  isSubPayload,
  isTimerPayload,
  isTowerFightPayload,
  isUserLevelUpPayload,
  isAchievementUnlockedPayload,
  isWatchStreakPayload,
  isXpBoostOrNull,
  isXpBoostPayload,
  resolveSocketPort,
} from '../../shared/events';
import { DEFAULT_HERO_ID } from '../../shared/heroes';
import { FOLLOW_GOAL_DESCRIPTION_MAX } from '../../shared/followers';
import { LOTTERY_CONFIG, LOTTERY_ENTRIES_MAX } from '../../shared/lottery';
import { PIVO_TIER_THRESHOLDS } from '../../shared/pivo';
import { PROFILE_SAMPLE } from '../../shared/testEvents';

type Guard = (value: unknown) => boolean;
type Sample = Record<string, unknown>;

// Общая проверка: образец проходит, не-объекты нет, а без любого обязательного поля payload отвергается
const expectGuard = (guard: Guard, sample: Sample, required: string[]) => {
  expect(guard(sample)).toBe(true);
  for (const junk of [null, undefined, 5, 'text', true, []]) expect(guard(junk)).toBe(false);
  for (const key of required) {
    const { [key]: _removed, ...rest } = sample;
    expect(guard(rest), `без поля ${key}`).toBe(false);
  }
};
const bad = (guard: Guard, sample: Sample, patch: Sample) => guard({ ...sample, ...patch });

const who = { userId: 'u1', username: 'fox' };
const longName = 'x'.repeat(65);

describe('состояние стрима и буст', () => {
  const stream = { lvl: 3, newXp: 120, startXp: 100, maxXp: 300 };

  it('stream state', () => {
    expectGuard(isStreamStatePayload, stream, ['lvl', 'newXp', 'startXp', 'maxXp']);
    expect(bad(isStreamStatePayload, stream, { lvl: 0 })).toBe(false);
    expect(bad(isStreamStatePayload, stream, { maxXp: 100 })).toBe(false);
    expect(bad(isStreamStatePayload, stream, { newXp: 1.5 })).toBe(false);
  });

  it('xp boost: множитель от 2 до 100, null означает «буста нет»', () => {
    const boost = { multiplier: 2, expiresAt: Date.now() + 60_000 };
    expectGuard(isXpBoostPayload, boost, ['multiplier', 'expiresAt']);
    expect(bad(isXpBoostPayload, boost, { multiplier: 1 })).toBe(false);
    expect(bad(isXpBoostPayload, boost, { multiplier: 101 })).toBe(false);
    expect(isXpBoostOrNull(null)).toBe(true);
    expect(isXpBoostOrNull(boost)).toBe(true);
    expect(isXpBoostOrNull(undefined)).toBe(false);
    expect(isXpBoostOrNull({ multiplier: 1 })).toBe(false);
  });

  it('таймер: название, цвет, конец и необязательная пауза', () => {
    const timer = { title: 'BRB', color: 'red', endsAt: Date.now() + 1000 };
    expectGuard(isTimerPayload, timer, ['title', 'color', 'endsAt']);
    expect(bad(isTimerPayload, timer, { title: '' })).toBe(false);
    expect(bad(isTimerPayload, timer, { title: 'x'.repeat(TIMER_TITLE_MAX + 1) })).toBe(false);
    expect(bad(isTimerPayload, timer, { color: 'pink' })).toBe(false);
    expect(bad(isTimerPayload, timer, { pausedLeftMs: 5000 })).toBe(true);
    expect(bad(isTimerPayload, timer, { pausedLeftMs: 0 })).toBe(false);
  });

  it('follow goal: id, description, currentAmount, targetAmount, achieved или null', () => {
    const goal = { id: 'g1', description: 'Road to 1k', currentAmount: 420, targetAmount: 1000, achieved: false };
    expectGuard(isFollowGoalPayload, goal, ['id', 'description', 'currentAmount', 'targetAmount', 'achieved']);
    expect(bad(isFollowGoalPayload, goal, { description: '' })).toBe(true);
    expect(bad(isFollowGoalPayload, goal, { description: 'x'.repeat(FOLLOW_GOAL_DESCRIPTION_MAX + 1) })).toBe(false);
    expect(bad(isFollowGoalPayload, goal, { currentAmount: -1 })).toBe(false);
    expect(bad(isFollowGoalPayload, goal, { targetAmount: 0 })).toBe(false);
    expect(bad(isFollowGoalPayload, goal, { achieved: 'yes' })).toBe(false);
    expect(isFollowGoalOrNull(null)).toBe(true);
    expect(isFollowGoalOrNull(goal)).toBe(true);
    expect(isFollowGoalOrNull(undefined)).toBe(false);
    expect(isFollowGoalOrNull({ id: 'g1' })).toBe(false);
  });
});

describe('чат', () => {
  const flags = Object.fromEntries(
    ['isMod', 'isFollower', 'isFounder', 'isSubscriber', 'isVip', 'isPermanentVip', 'isBroadcaster', 'isBot', 'isHighlight', 'isAction'].map(
      (flag) => [flag, false],
    ),
  );
  const chat = {
    id: 'm1',
    ...who,
    displayName: 'Fox',
    color: '#ff0000',
    text: 'hello',
    badges: ['a.png'],
    emotes: { '25': ['0-4'] },
    timestamp: Date.now(),
    userLvl: 5,
    ...flags,
  };

  it('сообщение: обязательные поля и флаги', () => {
    expectGuard(isChatMessagePayload, chat, [
      'id', 'userId', 'username', 'displayName', 'color', 'text', 'badges', 'emotes', 'timestamp', 'userLvl', 'isMod', 'isBot', 'isAction',
    ]);
  });

  it('сообщение: границы длины и типы', () => {
    expect(bad(isChatMessagePayload, chat, { text: 'x'.repeat(501) })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { color: 'x'.repeat(17) })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { badges: Array(11).fill('b') })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { badges: [1] })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { userLvl: 0 })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { isMod: 'no' })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { emotes: 'x' })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { emotes: { '25': [1] } })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { id: longName })).toBe(false);
  });

  it('сообщение: необязательные announcement, стрик и герой', () => {
    expect(bad(isChatMessagePayload, chat, { isAnnouncement: true, announceColor: 'purple' })).toBe(true);
    expect(bad(isChatMessagePayload, chat, { isAnnouncement: 'yes' })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { announceColor: 'pink' })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { watchStreak: { value: 3, reward: 0 } })).toBe(true);
    expect(bad(isChatMessagePayload, chat, { watchStreak: { value: 0, reward: 0 } })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { watchStreak: 5 })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { hero: { heroId: DEFAULT_HERO_ID } })).toBe(true);
    expect(bad(isChatMessagePayload, chat, { hero: { heroId: 'нет такого' } })).toBe(false);
    expect(bad(isChatMessagePayload, chat, { hero: 'x' })).toBe(false);
  });

  it('смена героя: герой должен быть из каталога', () => {
    const changed = { userId: 'u1', heroId: DEFAULT_HERO_ID };
    expectGuard(isHeroChangedPayload, changed, ['userId', 'heroId']);
    expect(bad(isHeroChangedPayload, changed, { heroId: 'нет такого' })).toBe(false);
  });
});

describe('алерты', () => {
  it('follow, raid, vip', () => {
    expectGuard(isFollowPayload, who, ['userId', 'username']);
    expectGuard(isAddVipPayload, who, ['userId', 'username']);
    expect(bad(isFollowPayload, who, { username: '' })).toBe(false);
    expect(bad(isFollowPayload, who, { username: longName })).toBe(false);
    const raid = { raiderId: 'r1', raiderName: 'raider', viewers: 12 };
    expectGuard(isRaidPayload, raid, ['raiderId', 'raiderName', 'viewers']);
    expect(bad(isRaidPayload, raid, { viewers: -1 })).toBe(false);
  });

  it('награда за баллы: rewardId необязателен', () => {
    const reward = { ...who, rewardTitle: 'Hydrate', redemptionId: 'r1' };
    expectGuard(isRewardRedeemPayload, reward, ['userId', 'username', 'rewardTitle', 'redemptionId']);
    expect(bad(isRewardRedeemPayload, reward, { rewardId: 'abc' })).toBe(true);
    expect(bad(isRewardRedeemPayload, reward, { rewardId: '' })).toBe(false);
  });

  it('bits: аноним допустим, ноль битов нет', () => {
    expectGuard(isBitsPayload, { username: 'fox', bits: 100 }, ['bits']);
    expect(isBitsPayload({ username: null, bits: 5 })).toBe(true);
    expect(isBitsPayload({ username: 'fox', bits: 0 })).toBe(false);
    expect(isBitsPayload({ bits: 5 })).toBe(false);
  });

  it('подписки: три вида и три уровня', () => {
    expect(isSubPayload({ kind: 'new', ...who, tier: '1000' })).toBe(true);
    expect(isSubPayload({ kind: 'resub', ...who, tier: '2000', months: 6 })).toBe(true);
    expect(isSubPayload({ kind: 'resub', ...who, tier: '2000', months: 0 })).toBe(false);
    expect(isSubPayload({ kind: 'gift', username: 'fox', tier: '3000', amount: 5 })).toBe(true);
    expect(isSubPayload({ kind: 'gift', username: null, tier: '3000', amount: 5 })).toBe(true);
    expect(isSubPayload({ kind: 'gift', username: 'fox', tier: '3000', amount: 0 })).toBe(false);
    expect(isSubPayload({ kind: 'new', ...who, tier: '4000' })).toBe(false);
    expect(isSubPayload({ kind: 'prime', ...who, tier: '1000' })).toBe(false);
    expect(isSubPayload({ kind: 'new', userId: '', username: 'fox', tier: '1000' })).toBe(false);
    expect(isSubPayload(null)).toBe(false);
  });

  it('watch streak', () => {
    const streak = { ...who, streakValue: 7, xpAwarded: 10, coinsAwarded: 20, isRepeat: false };
    expectGuard(isWatchStreakPayload, streak, ['userId', 'streakValue', 'xpAwarded', 'coinsAwarded', 'isRepeat']);
    expect(bad(isWatchStreakPayload, streak, { streakValue: 0 })).toBe(false);
    expect(bad(isWatchStreakPayload, streak, { isRepeat: 1 })).toBe(false);
  });

  it('сундук, билет лотереи: язык должен быть известным', () => {
    const chest = { ...who, coinAmount: 200, lang: 'ru' };
    expectGuard(isFishingChestPayload, chest, ['coinAmount', 'lang']);
    expect(bad(isFishingChestPayload, chest, { lang: 'de' })).toBe(false);
    expect(bad(isFishingChestPayload, chest, { coinAmount: 0 })).toBe(false);
    expectGuard(isLotteryTicketPayload, { ...who, lang: 'en' }, ['lang']);
    expect(isLotteryTicketPayload({ ...who, lang: 'de' })).toBe(false);
  });

  it('золотое пиво: ступень в пределах каталога', () => {
    const beer = { ...who, goldenBeers: 7, tier: 3, isNewTier: true };
    expectGuard(isGoldenBeerPayload, beer, ['goldenBeers', 'tier', 'isNewTier']);
    expect(bad(isGoldenBeerPayload, beer, { tier: 0 })).toBe(false);
    expect(bad(isGoldenBeerPayload, beer, { tier: PIVO_TIER_THRESHOLDS.length + 1 })).toBe(false);
  });

  it('level up: герой и уровень героя необязательны', () => {
    const levelUp = { ...who, newLevel: 5, fromLevel: 4, xp: 300 };
    expectGuard(isUserLevelUpPayload, levelUp, ['newLevel', 'fromLevel', 'xp']);
    expect(bad(isUserLevelUpPayload, levelUp, { heroId: DEFAULT_HERO_ID, heroLevel: 3 })).toBe(true);
    expect(bad(isUserLevelUpPayload, levelUp, { heroId: 'нет такого' })).toBe(false);
    expect(bad(isUserLevelUpPayload, levelUp, { heroLevel: 0 })).toBe(false);
    expect(bad(isUserLevelUpPayload, levelUp, { newLevel: 10_001 })).toBe(false);
  });

  it('achievement unlocked: проверяет категорию, ступень, редкость и значение', () => {
    const achievement = { ...who, category: 'jackpot', level: 2, fromLevel: 1, rarity: 5, value: 2 };
    expectGuard(isAchievementUnlockedPayload, achievement, ['level', 'fromLevel', 'rarity', 'value']);
    expect(bad(isAchievementUnlockedPayload, achievement, { category: '' })).toBe(false);
    expect(bad(isAchievementUnlockedPayload, achievement, { rarity: 6 })).toBe(false);
    expect(bad(isAchievementUnlockedPayload, achievement, { level: 0 })).toBe(false);
  });
});

describe('лотерея, рулетка, банк', () => {
  const draw = {
    id: 'd1',
    total: 3,
    entries: ['a', 'b', 'c'],
    winners: [{ ...who, returning: false }],
    lang: 'en',
  };

  it('розыгрыш: победители в пределах числа мест и участников', () => {
    expectGuard(isLotteryDrawPayload, draw, ['id', 'total', 'entries', 'winners', 'lang']);
    expect(bad(isLotteryDrawPayload, draw, { winners: [] })).toBe(false);
    expect(
      bad(isLotteryDrawPayload, draw, {
        winners: Array(LOTTERY_CONFIG.WINNERS_COUNT + 1).fill({ ...who, returning: false }),
      }),
    ).toBe(false);
    expect(bad(isLotteryDrawPayload, draw, { total: 0 })).toBe(false);
    expect(bad(isLotteryDrawPayload, draw, { winners: [{ ...who, returning: false }, { ...who, returning: true }], total: 1 })).toBe(false);
    expect(bad(isLotteryDrawPayload, draw, { winners: [{ ...who }] })).toBe(false);
    expect(bad(isLotteryDrawPayload, draw, { entries: Array(LOTTERY_ENTRIES_MAX + 1).fill('a') })).toBe(false);
    expect(bad(isLotteryDrawPayload, draw, { entries: [1] })).toBe(false);
  });

  it('список участников: имён не больше, чем всего', () => {
    const list = { total: 3, names: ['a', 'b'], lang: 'uk' };
    expectGuard(isLotteryParticipantsPayload, list, ['total', 'names', 'lang']);
    expect(bad(isLotteryParticipantsPayload, list, { total: 1 })).toBe(false);
  });

  it('рулетка: флаг джекпота совпадает с типом приза', () => {
    const spin = { ...who, prizeType: 'coins', coinAmount: 60, xpAmount: 0, jackpotWon: false, jackpotTotalAfter: 500 };
    expectGuard(isRouletteSpinPayload, spin, ['prizeType', 'coinAmount', 'xpAmount', 'jackpotWon', 'jackpotTotalAfter']);
    expect(bad(isRouletteSpinPayload, spin, { prizeType: 'jackpot' })).toBe(false);
    expect(bad(isRouletteSpinPayload, spin, { prizeType: 'jackpot', jackpotWon: true })).toBe(true);
    expect(bad(isRouletteSpinPayload, spin, { prizeType: 'gold' })).toBe(false);
  });

  it('банк', () => {
    expectGuard(isJackpotPayload, { jackpotTotal: 100 }, ['jackpotTotal']);
    expect(isJackpotPayload({ jackpotTotal: -1 })).toBe(false);
  });

  it('бой башни (dev:tower-fight)', () => {
    const sample = {
      id: 1,
      userId: 'u1',
      displayName: 'Fox',
      heroId: 'valkyrie',
      heroSkin: 'valkyrie/lv15',
      level: 25,
      floor: 48,
      won: true,
      firstConquer: false,
      hero: { name: 'Valkyrie', maxHp: 450 },
      enemy: { kind: 'hero', spriteId: 'seer/lv15', name: 'Seer', maxHp: 220, tint: null },
      turns: [],
      bonus: 'fury',
      queued: [],
    };
    expect(isTowerFightPayload(sample)).toBe(true);
    expect(isTowerFightPayload({ ...sample, heroAscension: 2, enemy: { ...sample.enemy, ascension: 1 } })).toBe(true);
    expect(isTowerFightPayload({ ...sample, heroAscension: 3 })).toBe(false);
    expect(isTowerFightPayload({ ...sample, enemy: { ...sample.enemy, ascension: 3 } })).toBe(false);
    expect(isTowerFightPayload({ ...sample, heroSkin: 'valkyrie/lv99' })).toBe(false);
    expect(isTowerFightPayload({ ...sample, enemy: { ...sample.enemy, kind: 'other' } })).toBe(false);
  });
});

describe('карточки', () => {
  const entry = { rank: 1, ...who, lvl: 5, xp: 100 };

  it('профиль: образец из админки проходит, неверные поля нет', () => {
    expect(isProfileShowPayload(PROFILE_SAMPLE)).toBe(true);
    for (const junk of [null, 5, 'x']) expect(isProfileShowPayload(junk)).toBe(false);
    expect(isProfileShowPayload({ ...PROFILE_SAMPLE, duel: { title: 'Боец', wins: 3, botBestStreak: 2 } })).toBe(true);
    expect(isProfileShowPayload({ ...PROFILE_SAMPLE, duel: { title: null, wins: 0, botBestStreak: 0 } })).toBe(true);
    expect(isProfileShowPayload({ ...PROFILE_SAMPLE, duel: { title: '', wins: 0, botBestStreak: 0 } })).toBe(false);
    expect(isProfileShowPayload({ ...PROFILE_SAMPLE, duel: { title: null, wins: -1, botBestStreak: 0 } })).toBe(false);
    const sample = PROFILE_SAMPLE as unknown as Sample;
    for (const key of ['userId', 'color', 'lvl', 'coins', 'heroId', 'heroLevel', 'bestStreak', 'earned', 'badges', 'isLuckyVip', 'isFollower']) {
      const { [key]: _removed, ...rest } = sample;
      expect(isProfileShowPayload(rest), `без ${key}`).toBe(false);
    }
    expect(bad(isProfileShowPayload, sample, { maxXp: 100, startXp: 100 })).toBe(false);
    expect(bad(isProfileShowPayload, sample, { heroId: null, heroLevel: null, heroXp: null })).toBe(true);
    expect(bad(isProfileShowPayload, sample, { heroLevel: 1001 })).toBe(false);
    expect(bad(isProfileShowPayload, sample, { heroAscension: 2 })).toBe(true);
    expect(bad(isProfileShowPayload, sample, { heroAscension: 3 })).toBe(false);
    expect(bad(isProfileShowPayload, sample, { heroXp: -1 })).toBe(false);
    expect(bad(isProfileShowPayload, sample, { bestStreak: null })).toBe(true);
    expect(bad(isProfileShowPayload, sample, { badges: Array(9).fill({ category: 'a', level: 1, rarity: 1, value: 0 }) })).toBe(false);
    expect(bad(isProfileShowPayload, sample, { badges: [{ category: 'a', level: 1, rarity: 6, value: 0 }] })).toBe(false);
    expect(bad(isProfileShowPayload, sample, { badges: [5] })).toBe(false);
    expect(bad(isProfileShowPayload, sample, { isMod: 'no' })).toBe(false);
  });

  it('лидерборд: до десяти строк и своя строка или null', () => {
    const board = { requesterId: 'u1', requesterName: 'fox', entries: [entry], you: null };
    expectGuard(isLeaderboardShowPayload, board, ['requesterId', 'requesterName', 'entries', 'you']);
    expect(bad(isLeaderboardShowPayload, board, { you: entry })).toBe(true);
    expect(bad(isLeaderboardShowPayload, board, { you: { ...entry, rank: 0 } })).toBe(false);
    expect(bad(isLeaderboardShowPayload, board, { entries: Array(11).fill(entry) })).toBe(false);
    expect(bad(isLeaderboardShowPayload, board, { entries: [{ rank: 1 }] })).toBe(false);
  });

  it('магазин: герои только из каталога', () => {
    const shop = { userId: 'u1', displayName: 'Fox', coins: 10, ownedHeroIds: [DEFAULT_HERO_ID], activeHeroId: DEFAULT_HERO_ID, prefix: '!' };
    expectGuard(isShopShowPayload, shop, ['userId', 'displayName', 'coins', 'ownedHeroIds', 'activeHeroId', 'prefix']);
    expect(bad(isShopShowPayload, shop, { activeHeroId: null })).toBe(true);
    expect(bad(isShopShowPayload, shop, { activeHeroId: 'нет такого' })).toBe(false);
    expect(bad(isShopShowPayload, shop, { ownedHeroIds: ['нет такого'] })).toBe(false);
    expect(bad(isShopShowPayload, shop, { ownedHeroIds: Array(65).fill(DEFAULT_HERO_ID) })).toBe(false);
    expect(bad(isShopShowPayload, shop, { prefix: '' })).toBe(false);
  });
});

describe('порт сокета', () => {
  it('берёт целое значение в пределах портов, иначе порт по умолчанию', () => {
    expect(resolveSocketPort('4000')).toBe(4000);
    expect(resolveSocketPort(undefined)).toBe(DEFAULT_SOCKET_PORT);
    expect(resolveSocketPort('')).toBe(DEFAULT_SOCKET_PORT);
    expect(resolveSocketPort('abc')).toBe(DEFAULT_SOCKET_PORT);
    expect(resolveSocketPort('0')).toBe(DEFAULT_SOCKET_PORT);
    expect(resolveSocketPort('70000')).toBe(DEFAULT_SOCKET_PORT);
    expect(resolveSocketPort('3000.5')).toBe(DEFAULT_SOCKET_PORT);
  });
});

describe('проверка рейд-босса из эмулятора', () => {
  it('принимает от одного до трёхсот бойцов', () => {
    expect(isRaidBossTestPayload({ fighters: 1 })).toBe(true);
    expect(isRaidBossTestPayload({ fighters: 300 })).toBe(true);
  });

  it('отклоняет нуль, больше предела, дробь и не объект', () => {
    expect(isRaidBossTestPayload({ fighters: 0 })).toBe(false);
    expect(isRaidBossTestPayload({ fighters: 301 })).toBe(false);
    expect(isRaidBossTestPayload({ fighters: 2.5 })).toBe(false);
    expect(isRaidBossTestPayload({ fighters: '5' })).toBe(false);
    expect(isRaidBossTestPayload(null)).toBe(false);
  });
});
