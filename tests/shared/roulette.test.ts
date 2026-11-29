import { describe, expect, it } from 'vitest';
import {
  JACKPOT_SEED,
  ROULETTE_PRICE,
  ROULETTE_PRIZES,
  ROULETTE_PRIZE_WEIGHTS,
  ROULETTE_SEGMENT_IDS,
  ROULETTE_TOTAL_WEIGHT,
  pickSegment,
  spinLoss,
  toSegmentId,
} from '../../shared/roulette';

// rng возвращает заранее заданный бросок, так выбор проверяется без случайности
const roll = (value: number) => () => value;

describe('рулетка: веса', () => {
  it('сумма весов 1000 (шансы ×10)', () => {
    expect(ROULETTE_TOTAL_WEIGHT).toBe(1000);
  });

  it('у каждого сегмента есть приз', () => {
    for (const id of ROULETTE_SEGMENT_IDS) {
      expect(ROULETTE_PRIZES[id]).toBeDefined();
    }
  });

  it('джекпот один из тысячи', () => {
    expect(ROULETTE_PRIZE_WEIGHTS.jackpot).toBe(1);
  });
});

describe('pickSegment', () => {
  it('берёт первый сегмент на нижней границе и последний на верхней', () => {
    expect(pickSegment(roll(0))).toBe('empty');
    expect(pickSegment(roll(ROULETTE_TOTAL_WEIGHT - 1))).toBe('jackpot');
  });

  it('переключает сегмент ровно на границе веса', () => {
    expect(pickSegment(roll(ROULETTE_PRIZE_WEIGHTS.empty - 1))).toBe('empty');
    expect(pickSegment(roll(ROULETTE_PRIZE_WEIGHTS.empty))).toBe('coins60');
  });

  it('передаёт в rng общий вес как верхнюю границу', () => {
    let received = 0;
    pickSegment((max) => {
      received = max;
      return 0;
    });
    expect(received).toBe(ROULETTE_TOTAL_WEIGHT);
  });

  it('слишком большой бросок не выходит за последний сегмент', () => {
    expect(pickSegment(roll(ROULETTE_TOTAL_WEIGHT + 100))).toBe('jackpot');
  });

  it('каждый бросок от 0 до 999 даёт известный сегмент', () => {
    for (let i = 0; i < ROULETTE_TOTAL_WEIGHT; i++) {
      expect(ROULETTE_SEGMENT_IDS).toContain(pickSegment(roll(i)));
    }
  });
});

describe('toSegmentId', () => {
  it('обратно находит сегмент по призу', () => {
    for (const id of ROULETTE_SEGMENT_IDS) {
      expect(toSegmentId(ROULETTE_PRIZES[id])).toBe(id);
    }
  });

  it('джекпот определяется по типу, даже если сумма равна банку', () => {
    expect(toSegmentId({ prizeType: 'jackpot', coinAmount: 12345, xpAmount: 0 })).toBe('jackpot');
  });

  it('неизвестный приз считается пустым', () => {
    expect(toSegmentId({ prizeType: 'coins', coinAmount: 7, xpAmount: 0 })).toBe('empty');
  });
});

describe('spinLoss', () => {
  it('пустой спин теряет всю цену', () => {
    expect(spinLoss(ROULETTE_PRIZES.empty)).toBe(ROULETTE_PRICE);
  });

  it('приз дороже ставки не даёт отрицательного проигрыша', () => {
    expect(spinLoss(ROULETTE_PRIZES.coins1000)).toBe(0);
  });

  it('джекпот всегда в плюсе', () => {
    expect(spinLoss({ prizeType: 'jackpot', coinAmount: 0, xpAmount: 0 })).toBe(0);
  });

  it('стартовый банк положительный', () => {
    expect(JACKPOT_SEED).toBeGreaterThan(0);
  });
});
