import { describe, expect, it } from 'vitest';
import {
  CAMPFIRE_CALLS,
  CAMPFIRE_SLOT_OFFSETS,
  CAMPFIRE_WARM_MS,
  CAMPFIRE_X_PERCENT,
  VISIT_HOLD_MS,
  campfireBehavior,
  findMentionedUserIds,
  meetingPoints,
  pickCall,
  pickFollowers,
  pickFreeSlot,
  randomTickMs,
  randomVisitMs,
  randomWarmMs,
  slotX,
} from '../../shared/campfire';

const heroes = [
  { userId: '1', username: 'luckyfoxcode', displayName: 'LuckyFoxCode' },
  { userId: '2', username: 'dasha_cat', displayName: 'Даша' },
  { userId: '3', username: 'bob', displayName: 'Bob' },
];

describe('костёр: места', () => {
  it('центры мест вокруг костра, без повторов', () => {
    const xs = CAMPFIRE_SLOT_OFFSETS.map((_, i) => slotX(i));
    expect(new Set(xs).size).toBe(xs.length);
    expect(xs.every((x) => x > 0 && x < 100)).toBe(true);
    expect(slotX(0)).toBe(CAMPFIRE_X_PERCENT + CAMPFIRE_SLOT_OFFSETS[0]);
  });

  it('берёт ближайшее свободное место', () => {
    expect(pickFreeSlot(new Set(), 0)).toBe(CAMPFIRE_SLOT_OFFSETS.indexOf(-18.5));
    expect(pickFreeSlot(new Set(), 100)).toBe(CAMPFIRE_SLOT_OFFSETS.indexOf(18.5));
    expect(pickFreeSlot(new Set([0]), 44)).not.toBe(0);
  });

  it('полный круг — null', () => {
    const all = new Set(CAMPFIRE_SLOT_OFFSETS.map((_, i) => i));
    expect(pickFreeSlot(all)).toBeNull();
  });

  it('meetingPoints: сходятся посередине, автор со своей стороны', () => {
    expect(meetingPoints(80, 20)).toEqual({ author: 53, target: 47 });
    expect(meetingPoints(20, 80)).toEqual({ author: 47, target: 53 });
  });

  it('meetingPoints: у края полосы не выходят за границы', () => {
    const right = meetingPoints(99, 96);
    expect(right.author).toBeLessThanOrEqual(95);
    expect(right.target).toBeLessThanOrEqual(95);
    const left = meetingPoints(1, 4);
    expect(left.author).toBeGreaterThanOrEqual(5);
    expect(left.target).toBeGreaterThanOrEqual(5);
  });
});

describe('костёр: @упоминания', () => {
  it('находит по логину и по имени без учёта регистра', () => {
    expect(findMentionedUserIds('привет @DASHA_cat!', '1', heroes)).toEqual(['2']);
    expect(findMentionedUserIds('эй @даша', '1', heroes)).toEqual(['2']);
    expect(findMentionedUserIds('@bob и @Даша', '1', heroes)).toEqual(['3', '2']);
  });

  it('игнорирует автора, повторы, чужих и почту', () => {
    expect(findMentionedUserIds('@luckyfoxcode сам себе', '1', heroes)).toEqual([]);
    expect(findMentionedUserIds('@bob @bob', '1', heroes)).toEqual(['3']);
    expect(findMentionedUserIds('@nobody', '1', heroes)).toEqual([]);
    expect(findMentionedUserIds('mail me a@bob.com', '1', heroes)).toEqual([]);
    expect(findMentionedUserIds('без упоминаний', '1', heroes)).toEqual([]);
  });
});

describe('костёр: зов и случайности', () => {
  it('pickFollowers: без звавшего, не больше max, без повторов', () => {
    const picked = pickFollowers(['a', 'b', 'c', 'd'], 'a', 2, () => 0);
    expect(picked).toEqual(['b', 'c']);
    expect(pickFollowers(['a'], 'a', 3)).toEqual([]);
    expect(new Set(pickFollowers(['a', 'b', 'c', 'd', 'e'], 'a', 10)).size).toBe(4);
  });

  it('границы случайных пауз и реплика', () => {
    expect(randomWarmMs(() => 0)).toBe(CAMPFIRE_WARM_MS.min);
    expect(randomWarmMs(() => 1)).toBe(CAMPFIRE_WARM_MS.max);
    expect(randomVisitMs(() => 0)).toBe(VISIT_HOLD_MS.min);
    expect(randomTickMs(() => 1)).toBeGreaterThan(randomTickMs(() => 0));
    expect(pickCall(() => 0)).toBe(CAMPFIRE_CALLS[0]);
    expect(CAMPFIRE_CALLS).toContain(pickCall(() => 0.9999999));
    expect(CAMPFIRE_CALLS).toContain(pickCall(() => 1));
  });

  it('лёгкая тема зовёт только в тишине, полная и при живом чате', () => {
    expect(campfireBehavior('light').randomWarm).toBe(false);
    expect(campfireBehavior('light').gatherOnQuiet).toBe(true);
    expect(campfireBehavior('full').randomWarm).toBe(true);
    expect(campfireBehavior('full').maxFollowers).toBeGreaterThan(campfireBehavior('light').maxFollowers);
  });
});
