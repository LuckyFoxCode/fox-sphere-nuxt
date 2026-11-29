import { describe, expect, it } from 'vitest';
import {
  STREAM_XP_STEP,
  buildStreamState,
  getLevelRange,
  getStreamLevel,
  getXpThresholdForLevel,
} from '../../shared/xp';

describe('getXpThresholdForLevel', () => {
  it('считает накопительный порог: step * (0 + 1 + ... + lvl)', () => {
    expect(getXpThresholdForLevel(0)).toBe(0);
    expect(getXpThresholdForLevel(1)).toBe(100);
    expect(getXpThresholdForLevel(2)).toBe(300);
    expect(getXpThresholdForLevel(3)).toBe(600);
  });

  it('учитывает свой шаг', () => {
    expect(getXpThresholdForLevel(3, 1000)).toBe(6000);
  });
});

describe('getLevelRange', () => {
  it('границы уровня идут встык', () => {
    expect(getLevelRange(2)).toEqual({ startXp: 100, maxXp: 300 });
    expect(getLevelRange(3).startXp).toBe(getLevelRange(2).maxXp);
  });
});

describe('getStreamLevel', () => {
  it('не меняет уровень, пока порог не достигнут', () => {
    expect(getStreamLevel(1, STREAM_XP_STEP - 1)).toBe(1);
  });

  it('повышает уровень ровно на пороге', () => {
    expect(getStreamLevel(1, STREAM_XP_STEP)).toBe(2);
  });

  it('может перескочить несколько уровней за раз', () => {
    expect(getStreamLevel(1, getXpThresholdForLevel(4, STREAM_XP_STEP))).toBe(5);
  });

  it('вниз уровень не опускается', () => {
    expect(getStreamLevel(5, 0)).toBe(5);
  });
});

describe('buildStreamState', () => {
  it('собирает уровень, XP и границы для шапки', () => {
    expect(buildStreamState(2, 1500)).toEqual({
      lvl: 2,
      newXp: 1500,
      startXp: 1000,
      maxXp: 3000,
    });
  });
});
