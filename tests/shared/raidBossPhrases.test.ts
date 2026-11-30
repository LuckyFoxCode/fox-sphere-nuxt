import { describe, expect, it } from 'vitest';
import {
  BOSS_CALLS,
  BOSS_LOST,
  BOSS_PHASE,
  BOSS_START,
  BOSS_WON,
  HERO_CRIES,
  HERO_FIRST_CRIES,
  createDeck,
} from '../../shared/raidBossPhrases';

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe('реплики арены', () => {
  it('фраз много, они не пустые и не повторяются внутри списка', () => {
    const lists = [BOSS_CALLS, BOSS_START, ...BOSS_PHASE, BOSS_WON, BOSS_LOST, HERO_CRIES, HERO_FIRST_CRIES];
    for (const list of lists) {
      expect(list.length).toBeGreaterThanOrEqual(4);
      expect(new Set(list).size).toBe(list.length);
      for (const phrase of list) expect(phrase.trim().length).toBeGreaterThan(0);
    }
    expect(HERO_CRIES.length).toBeGreaterThanOrEqual(20);
    expect(BOSS_CALLS.length).toBeGreaterThanOrEqual(15);
  });
});

describe('колода фраз', () => {
  it('пока колода не кончилась, фразы не повторяются', () => {
    const next = createDeck(HERO_CRIES, seeded(1));
    const drawn = Array.from({ length: HERO_CRIES.length }, next);
    expect(new Set(drawn).size).toBe(HERO_CRIES.length);
  });

  it('после круга колода тасуется заново, и на стыке одна и та же фраза подряд не выпадает', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const next = createDeck(['а', 'б', 'в'], seeded(seed));
      const drawn = Array.from({ length: 12 }, next);
      for (let index = 1; index < drawn.length; index += 1) expect(drawn[index]).not.toBe(drawn[index - 1]);
      expect(new Set(drawn.slice(0, 3)).size).toBe(3);
    }
  });

  it('одна фраза в колоде выдаётся снова и снова, пустая колода молчит', () => {
    const one = createDeck(['да']);
    expect([one(), one()]).toEqual(['да', 'да']);
    expect(createDeck([])()).toBe('');
  });
});
