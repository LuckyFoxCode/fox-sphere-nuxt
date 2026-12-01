import { describe, expect, it } from 'vitest';
import { mirror, TIERED_ART } from '../../app/utils/achievementIcons';

// Дуга: a rx ry rot large sweep x y. Флаги обязаны быть 0 или 1, иначе браузер пишет в консоль
// «<path> attribute d: Expected number» и не рисует фигуру (так было с глазами босса).
const badArcs = (d: string): boolean => {
  if (/NaN|undefined|Infinity/.test(d)) return true;
  for (const match of d.matchAll(/a([^a-zA-Z]*)/gi)) {
    const numbers = (match[1] ?? '').trim().split(/[\s,]+/).filter(Boolean);
    if (numbers.length === 0 || numbers.length % 7 !== 0) return true;
    for (let i = 0; i < numbers.length; i += 7) {
      if (!/^[01]$/.test(numbers[i + 3] ?? '') || !/^[01]$/.test(numbers[i + 4] ?? '')) return true;
    }
  }
  return false;
};

describe('картинки ачивок', () => {
  it('в путях всех категорий и ступеней нет битых дуг и NaN', () => {
    const bad: string[] = [];
    for (const [category, art] of Object.entries(TIERED_ART)) {
      for (let tier = 0; tier <= 8; tier++) {
        for (const shape of art(tier)) if (badArcs(shape.d)) bad.push(`${category}@${tier}: ${shape.d}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('mirror зеркалит абсолютные пути по оси x=50', () => {
    expect(mirror('M30 62L10 40Z')).toBe('M70 62L90 40Z');
  });
});
