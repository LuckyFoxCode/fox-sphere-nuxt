import { describe, expect, it } from 'vitest';
import {
  SECRET_MIN_LENGTH,
  isLotteryRunRequest,
  isUsableSecret,
  parseBoostRequest,
  parseRaidBossRequest,
  parseTimerRequest,
} from '../../shared/admin';
import { BOOST_CONFIG, TIMER_CONFIG } from '../../shared/economy';
import { TIMER_TITLE_MAX } from '../../shared/events';
import { COIN_REASONS } from '../../shared/viewers';

describe('секрет внутреннего API', () => {
  it('годится только длинный и не заглушка', () => {
    expect(isUsableSecret('a'.repeat(SECRET_MIN_LENGTH))).toBe(true);
    expect(isUsableSecret('a'.repeat(SECRET_MIN_LENGTH - 1))).toBe(false);
    expect(isUsableSecret('CHANGE_ME_' + 'a'.repeat(SECRET_MIN_LENGTH))).toBe(false);
    expect(isUsableSecret('')).toBe(false);
    expect(isUsableSecret(undefined)).toBe(false);
  });
});

describe('запрос буста', () => {
  it('stop принимается без минут', () => {
    expect(parseBoostRequest({ action: 'stop' })).toEqual({ action: 'stop' });
  });

  it('start принимает целые минуты в пределах', () => {
    expect(parseBoostRequest({ action: 'start', minutes: BOOST_CONFIG.MIN_MINUTES })).toEqual({
      action: 'start',
      minutes: BOOST_CONFIG.MIN_MINUTES,
    });
    expect(parseBoostRequest({ action: 'start', minutes: BOOST_CONFIG.MAX_MINUTES })).not.toBeNull();
  });

  it('отвергает выход за границы, дроби, чужие действия и не-объекты', () => {
    expect(parseBoostRequest({ action: 'start', minutes: BOOST_CONFIG.MIN_MINUTES - 1 })).toBeNull();
    expect(parseBoostRequest({ action: 'start', minutes: BOOST_CONFIG.MAX_MINUTES + 1 })).toBeNull();
    expect(parseBoostRequest({ action: 'start', minutes: 10.5 })).toBeNull();
    expect(parseBoostRequest({ action: 'start', minutes: '10' })).toBeNull();
    expect(parseBoostRequest({ action: 'start' })).toBeNull();
    expect(parseBoostRequest({ action: 'pause' })).toBeNull();
    expect(parseBoostRequest(null)).toBeNull();
    expect(parseBoostRequest('stop')).toBeNull();
  });
});

describe('запрос таймера', () => {
  it('pause, resume и stop принимаются без параметров', () => {
    for (const action of ['pause', 'resume', 'stop'] as const) {
      expect(parseTimerRequest({ action })).toEqual({ action });
    }
  });

  it('adjust только на плюс или минус одну минуту', () => {
    expect(parseTimerRequest({ action: 'adjust', minutes: 1 })).toEqual({ action: 'adjust', minutes: 1 });
    expect(parseTimerRequest({ action: 'adjust', minutes: -1 })).toEqual({ action: 'adjust', minutes: -1 });
    expect(parseTimerRequest({ action: 'adjust', minutes: 5 })).toBeNull();
  });

  it('start: пустое название превращается в Timer, длинное обрезается, цвет по умолчанию blue', () => {
    expect(parseTimerRequest({ action: 'start', minutes: 5 })).toEqual({
      action: 'start',
      minutes: 5,
      title: 'Timer',
      color: 'blue',
    });
    expect(parseTimerRequest({ action: 'start', minutes: 5, title: '   ' })).toMatchObject({ title: 'Timer', color: 'blue' });
    expect(parseTimerRequest({ action: 'start', minutes: 5, title: '  BRB  ', color: 'rose' })).toEqual({
      action: 'start',
      minutes: 5,
      title: 'BRB',
      color: 'rose',
    });
    const long = parseTimerRequest({ action: 'start', minutes: 5, title: 'x'.repeat(TIMER_TITLE_MAX + 20) });
    expect(long && 'title' in long ? long.title : '').toHaveLength(TIMER_TITLE_MAX);
  });

  it('start отвергает неверные минуты, цвет и название не строкой', () => {
    expect(parseTimerRequest({ action: 'start', minutes: 0 })).toBeNull();
    expect(parseTimerRequest({ action: 'start', minutes: TIMER_CONFIG.MAX_MINUTES + 1 })).toBeNull();
    expect(parseTimerRequest({ action: 'start', minutes: TIMER_CONFIG.MAX_MINUTES })).not.toBeNull();
    expect(parseTimerRequest({ action: 'start', minutes: 1.5 })).toBeNull();
    expect(parseTimerRequest({ action: 'start', minutes: 5, title: 7 })).toBeNull();
    expect(parseTimerRequest({ action: 'start', minutes: 5, color: 'green' })).toBeNull();
    expect(parseTimerRequest({ action: 'start', minutes: 5, color: 123 })).toBeNull();
    expect(parseTimerRequest({ action: 'boom' })).toBeNull();
    expect(parseTimerRequest(undefined)).toBeNull();
  });
});

describe('запрос розыгрыша', () => {
  it('нужно явное confirm: true', () => {
    expect(isLotteryRunRequest({ confirm: true })).toBe(true);
    expect(isLotteryRunRequest({ confirm: 'true' })).toBe(false);
    expect(isLotteryRunRequest({})).toBe(false);
    expect(isLotteryRunRequest(null)).toBe(false);
    expect(isLotteryRunRequest(true)).toBe(false);
  });
});

describe('подписи причин по монетам', () => {
  // Причины, которые пишет бот (bot/src) и которые перечислены в prisma/schema.prisma
  const written = [
    'GIFT',
    'LOTTERY',
    'CHANGE_POINTS',
    'WATCH_STREAK',
    'SPIN',
    'SPIN_PRIZE',
    'JACKPOT',
    'FISH',
    'HERO_PURCHASE',
    'FRUIT_PURCHASE',
    'TOWER_REWARD',
  ];

  it('у каждой причины есть русская подпись, а не сырой код', () => {
    for (const reason of written) {
      expect(COIN_REASONS[reason], reason).toBeTruthy();
    }
  });
});

describe('запрос рейд-босса', () => {
  it('start и stop принимаются без параметров', () => {
    expect(parseRaidBossRequest({ action: 'start' })).toEqual({ action: 'start' });
    expect(parseRaidBossRequest({ action: 'stop' })).toEqual({ action: 'stop' });
  });

  it('проверка: целое число бойцов в пределах', () => {
    expect(parseRaidBossRequest({ action: 'test', fighters: 12 })).toEqual({ action: 'test', fighters: 12 });
    for (const fighters of [1, 301, 2.5, '12', undefined]) {
      expect(parseRaidBossRequest({ action: 'test', fighters })).toBeNull();
    }
  });

  it('настройки: только булевы, валидный модификатор и хотя бы одно поле', () => {
    expect(parseRaidBossRequest({ action: 'settings', auto: true })).toEqual({ action: 'settings', auto: true });
    expect(parseRaidBossRequest({ action: 'settings', timer: false })).toEqual({ action: 'settings', timer: false });
    expect(parseRaidBossRequest({ action: 'settings', modifier: 'festive' })).toEqual({
      action: 'settings',
      modifier: 'festive',
    });
    expect(parseRaidBossRequest({ action: 'settings' })).toBeNull();
    expect(parseRaidBossRequest({ action: 'settings', auto: 'yes' })).toBeNull();
    expect(parseRaidBossRequest({ action: 'settings', modifier: 'mega-cheat' })).toBeNull();
  });

  it('награда: create и remove', () => {
    expect(parseRaidBossRequest({ action: 'reward', op: 'create' })).toEqual({ action: 'reward', op: 'create' });
    expect(parseRaidBossRequest({ action: 'reward', op: 'remove' })).toEqual({ action: 'reward', op: 'remove' });
    expect(parseRaidBossRequest({ action: 'reward', op: 'x' })).toBeNull();
  });

  it('мусор отклоняется', () => {
    for (const value of [null, 'start', 5, {}, { action: 'nope' }]) expect(parseRaidBossRequest(value)).toBeNull();
  });
});
