import { describe, expect, it } from 'vitest';
import {
  isAddVipPayload,
  isBitsPayload,
  isFishingChestPayload,
  isFollowPayload,
  isGoldenBeerPayload,
  isLeaderboardShowPayload,
  isLotteryTicketPayload,
  isProfileShowPayload,
  isRaidPayload,
  isRewardRedeemPayload,
  isShopShowPayload,
  isSubPayload,
  isUserLevelUpPayload,
  isWatchStreakPayload,
} from '../../shared/events';
import {
  PROFILE_SAMPLE,
  TEST_EVENTS,
  TEST_NAME_MAX,
  emitTestEvent,
  isTestEventKind,
  parseTestName,
  type TestEventKind,
} from '../../shared/testEvents';

const options = { username: 'Tester', lang: 'ru' as const, prefix: '!t' };

// Какое событие оверлея шлёт каждый вид и чем проверяется его payload (у части видов своей проверки нет)
const expected: Record<TestEventKind, { event: string; guard?: (value: unknown) => boolean }> = {
  follow: { event: 'twitch:follow', guard: isFollowPayload },
  raid: { event: 'twitch:raid', guard: isRaidPayload },
  reward: { event: 'twitch:reward-redeem', guard: isRewardRedeemPayload },
  'sub-new': { event: 'twitch:sub', guard: isSubPayload },
  'sub-resub': { event: 'twitch:sub', guard: isSubPayload },
  'sub-gift': { event: 'twitch:sub', guard: isSubPayload },
  bits: { event: 'twitch:bits', guard: isBitsPayload },
  'watch-streak': { event: 'twitch:watch-streak', guard: isWatchStreakPayload },
  chest: { event: 'fishing:chest', guard: isFishingChestPayload },
  'golden-beer': { event: 'twitch:golden-beer', guard: isGoldenBeerPayload },
  'add-vip': { event: 'twitch:add-vip', guard: isAddVipPayload },
  'lottery-ticket': { event: 'lottery:ticket', guard: isLotteryTicketPayload },
  'level-up': { event: 'user:level-up', guard: isUserLevelUpPayload },
  'hero-level-up': { event: 'hero:level-up' },
  achievement: { event: 'achievement:unlocked' },
  profile: { event: 'profile:show', guard: isProfileShowPayload },
  shop: { event: 'shop:show', guard: isShopShowPayload },
  leaderboard: { event: 'leaderboard:show', guard: isLeaderboardShowPayload },
};

const emitOnce = (kind: TestEventKind) => {
  const calls: { event: string; payload: unknown }[] = [];
  emitTestEvent(((event: string, payload: unknown) => calls.push({ event, payload })) as never, kind, options);
  return calls;
};

describe('тестовые события админки', () => {
  it('каждый вид шлёт ровно одно ожидаемое событие', () => {
    expect(Object.keys(expected).sort()).toEqual(TEST_EVENTS.map((item) => item.kind).sort());
    for (const { kind } of TEST_EVENTS) {
      const calls = emitOnce(kind);
      expect(calls, kind).toHaveLength(1);
      expect(calls[0]!.event, kind).toBe(expected[kind].event);
    }
  });

  it('payload проходит ту же проверку, что и настоящие события', () => {
    for (const { kind } of TEST_EVENTS) {
      const guard = expected[kind].guard;
      if (guard) expect(guard(emitOnce(kind)[0]!.payload), kind).toBe(true);
    }
  });

  it('ник из запроса попадает в событие', () => {
    expect(emitOnce('follow')[0]!.payload).toMatchObject({ username: 'Tester' });
    expect(emitOnce('profile')[0]!.payload).toMatchObject({ displayName: 'Tester', username: 'tester' });
    expect(emitOnce('shop')[0]!.payload).toMatchObject({ prefix: '!t' });
    expect(emitOnce('chest')[0]!.payload).toMatchObject({ lang: 'ru' });
  });

  it('каждый раз новый зритель: id начинается с test-', () => {
    expect((emitOnce('follow')[0]!.payload as { userId: string }).userId).toMatch(/^test-\d+$/);
  });

  it('пример профиля проходит проверку', () => {
    expect(isProfileShowPayload(PROFILE_SAMPLE)).toBe(true);
  });
});

describe('разбор запроса', () => {
  it('isTestEventKind знает только свои виды', () => {
    expect(isTestEventKind('follow')).toBe(true);
    expect(isTestEventKind('нет')).toBe(false);
    expect(isTestEventKind(null)).toBe(false);
  });

  it('parseTestName: обрезает пробелы, ограничивает длину Twitch', () => {
    expect(parseTestName('  Fox ')).toBe('Fox');
    expect(parseTestName('')).toBeNull();
    expect(parseTestName('   ')).toBeNull();
    expect(parseTestName('x'.repeat(TEST_NAME_MAX))).not.toBeNull();
    expect(parseTestName('x'.repeat(TEST_NAME_MAX + 1))).toBeNull();
    expect(parseTestName(42)).toBeNull();
  });
});
