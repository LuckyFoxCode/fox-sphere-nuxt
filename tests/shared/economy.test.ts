import { describe, expect, it } from 'vitest';
import {
  COIN_EXCHANGE_PACKAGES,
  WATCH_STREAK_REWARD,
  isWatchStreakRewardLevel,
  matchCoinExchange,
  matchSpecialReward,
  watchStreakReward,
} from '../../shared/economy';
import {
  LOTTERY_DRAW_MS,
  lotteryReelMs,
} from '../../shared/lottery';

describe('watch streak', () => {
  it('награды на 3, 5, 7 и на каждом пятом от 10', () => {
    const levels = Array.from({ length: 31 }, (_, i) => i).filter(isWatchStreakRewardLevel);
    expect(levels).toEqual([3, 5, 7, 10, 15, 20, 25, 30]);
  });

  it('награда растёт линейно от стрика', () => {
    expect(watchStreakReward(5, false)).toEqual({
      xp: 5 * WATCH_STREAK_REWARD.XP_PER_STREAK,
      coins: 5 * WATCH_STREAK_REWARD.COINS_PER_STREAK,
    });
  });

  it('повторный рубеж платит вдвое меньше, с округлением вниз', () => {
    expect(watchStreakReward(5, true)).toEqual({ xp: 17, coins: 250 });
  });
});

describe('matchSpecialReward', () => {
  it('узнаёт награду по названию без учёта регистра и пробелов', () => {
    expect(matchSpecialReward({ title: '  Check My Stats ' })).toBe('stats');
    expect(matchSpecialReward({ title: 'FLEX LEADERBOARD' })).toBe('leaderboard');
  });

  it('если id задан, название уже не учитывается', () => {
    const ids = { stats: 'abc' };
    expect(matchSpecialReward({ id: 'abc', title: 'что угодно' }, ids)).toBe('stats');
    expect(matchSpecialReward({ id: 'zzz', title: 'check my stats' }, ids)).toBeNull();
  });

  it('обычная награда не опознаётся', () => {
    expect(matchSpecialReward({ title: 'Hydrate' })).toBeNull();
  });
});

describe('matchCoinExchange', () => {
  it('узнаёт пакеты по названию', () => {
    expect(matchCoinExchange({ title: 'coin pouch' })).toBe('pouch');
    expect(matchCoinExchange({ title: "Poke Master's Hoard" })).toBe('hoard');
  });

  it('чем дороже пакет, тем выгоднее курс', () => {
    const rate = (k: keyof typeof COIN_EXCHANGE_PACKAGES) =>
      COIN_EXCHANGE_PACKAGES[k].coins / COIN_EXCHANGE_PACKAGES[k].points;
    expect(rate('pouch')).toBeLessThan(rate('chest'));
    expect(rate('chest')).toBeLessThan(rate('hoard'));
  });

  it('если id задан, название уже не учитывается', () => {
    const ids = { chest: 'id-chest' };
    expect(matchCoinExchange({ id: 'id-chest', title: 'что угодно' }, ids)).toBe('chest');
    expect(matchCoinExchange({ id: 'other', title: 'Coin Chest' }, ids)).toBeNull();
  });

  it('неизвестная награда не опознаётся', () => {
    expect(matchCoinExchange({ title: 'Hydrate' })).toBeNull();
  });
});

describe('лотерея: барабаны', () => {
  it('единственное место стоит до конца розыгрыша', () => {
    expect(lotteryReelMs(1, 1)).toBe(LOTTERY_DRAW_MS);
  });

  it('последнее место встаёт первым, первое — в самом конце', () => {
    expect(lotteryReelMs(3, 3)).toBeLessThan(lotteryReelMs(2, 3));
    expect(lotteryReelMs(2, 3)).toBeLessThan(lotteryReelMs(1, 3));
    expect(lotteryReelMs(1, 3)).toBe(LOTTERY_DRAW_MS);
  });
});
