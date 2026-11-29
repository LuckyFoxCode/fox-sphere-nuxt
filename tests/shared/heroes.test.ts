import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMBAT_ANIMS } from '../../shared/combat';
import { FEATURES, NEW_MINOR_STEPS, STAGE_LABELS, isNewFeature } from '../../shared/features';
import {
  DEFAULT_HERO_ID,
  HEROES,
  findHeroByTerm,
  getDefaultHero,
  getHeroById,
  getHeroStats,
  isKnownHeroId,
  type HeroSpriteSheet,
} from '../../shared/heroes';

const root = resolve(__dirname, '../..');
const sheetsOf = (hero: (typeof HEROES)[number]): HeroSpriteSheet[] => [
  hero.idle,
  hero.walk,
  ...(hero.portrait ? [hero.portrait] : []),
];

describe('каталог героев', () => {
  it('id и имена не повторяются', () => {
    expect(new Set(HEROES.map((h) => h.id)).size).toBe(HEROES.length);
    expect(new Set(HEROES.map((h) => h.name.toLowerCase())).size).toBe(HEROES.length);
  });

  it('герой по умолчанию бесплатный и первый в каталоге', () => {
    expect(DEFAULT_HERO_ID).toBe(HEROES[0]!.id);
    expect(getDefaultHero().price).toBe(0);
  });

  it('у остальных героев цена положительная', () => {
    for (const hero of HEROES.slice(1)) expect(hero.price).toBeGreaterThan(0);
  });

  it('статы и рост положительные, максимум уровня больше первого', () => {
    for (const hero of HEROES) {
      expect(hero.maxLevel).toBeGreaterThan(1);
      for (const value of Object.values(hero.baseStats)) expect(value).toBeGreaterThan(0);
      for (const value of Object.values(hero.growth)) expect(value).toBeGreaterThan(0);
    }
  });

  it('сетки листов вмещают все кадры и частота кадров положительна', () => {
    for (const hero of HEROES) {
      for (const sheet of sheetsOf(hero)) {
        expect(sheet.columns * sheet.rows, `${hero.id}: ${sheet.path}`).toBeGreaterThanOrEqual(sheet.frames);
        expect(sheet.frameRate).toBeGreaterThan(0);
      }
    }
  });

  it('все картинки героя лежат в public/, в том числе листы боя', () => {
    for (const hero of HEROES) {
      for (const sheet of sheetsOf(hero)) {
        expect(existsSync(resolve(root, 'public', sheet.path)), sheet.path).toBe(true);
      }
      for (const anim of COMBAT_ANIMS) {
        const path = `public/assets/heroes/${hero.id}/${anim}.webp`;
        expect(existsSync(resolve(root, path)), path).toBe(true);
      }
    }
  });
});

describe('поиск героев', () => {
  it('getHeroById: известный id и откат на героя по умолчанию', () => {
    expect(getHeroById(HEROES[1]!.id).id).toBe(HEROES[1]!.id);
    expect(getHeroById('нет такого').id).toBe(DEFAULT_HERO_ID);
  });

  it('isKnownHeroId отличает настоящих от выдуманных', () => {
    expect(isKnownHeroId(DEFAULT_HERO_ID)).toBe(true);
    expect(isKnownHeroId('нет такого')).toBe(false);
  });

  it('findHeroByTerm: по id и по имени, без учёта регистра и пробелов', () => {
    const hero = HEROES[1]!;
    expect(findHeroByTerm(hero.id)?.id).toBe(hero.id);
    expect(findHeroByTerm(`  ${hero.name.toUpperCase()}  `)?.id).toBe(hero.id);
  });

  it('findHeroByTerm: опечатка даёт undefined, а не героя по умолчанию', () => {
    expect(findHeroByTerm('thugg')).toBeUndefined();
    expect(findHeroByTerm('')).toBeUndefined();
  });
});

describe('статы героя по уровню', () => {
  const hero = HEROES[0]!;

  it('первый уровень — базовые статы', () => {
    expect(getHeroStats(hero.id, 1)).toEqual(hero.baseStats);
    expect(getHeroStats(hero.id)).toEqual(hero.baseStats);
  });

  it('каждый уровень добавляет шаг роста, скорость не растёт', () => {
    const stats = getHeroStats(hero.id, 11);
    expect(stats.health).toBeCloseTo(hero.baseStats.health + hero.growth.health * 10, 2);
    expect(stats.attack).toBeCloseTo(hero.baseStats.attack + hero.growth.attack * 10, 2);
    expect(stats.defense).toBeCloseTo(hero.baseStats.defense + hero.growth.defense * 10, 2);
    expect(stats.speed).toBe(hero.baseStats.speed);
  });

  it('уровень ниже первого и дробный не ломают расчёт', () => {
    expect(getHeroStats(hero.id, 0)).toEqual(hero.baseStats);
    expect(getHeroStats(hero.id, -5)).toEqual(hero.baseStats);
    expect(getHeroStats(hero.id, 3.9)).toEqual(getHeroStats(hero.id, 3));
  });

  it('неизвестный герой считается как герой по умолчанию', () => {
    expect(getHeroStats('нет такого', 5)).toEqual(getHeroStats(DEFAULT_HERO_ID, 5));
  });
});

describe('функции и ярлыки', () => {
  const version = (JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { version: string }).version;

  it('NEW горит на версии появления и ещё на один минор, потом гаснет', () => {
    expect(NEW_MINOR_STEPS).toBe(2);
    expect(isNewFeature('0.2.0', '0.2.0')).toBe(true);
    expect(isNewFeature('0.2.0', '0.2.7')).toBe(true);
    expect(isNewFeature('0.2.0', '0.3.0')).toBe(true);
    expect(isNewFeature('0.2.0', '0.4.0')).toBe(false);
  });

  it('NEW не горит у функции из будущего, другой мажорной и при кривой версии', () => {
    expect(isNewFeature('0.5.0', '0.4.0')).toBe(false);
    expect(isNewFeature('1.0.0', '0.9.0')).toBe(false);
    expect(isNewFeature('abc', '0.2.0')).toBe(false);
    expect(isNewFeature('0.2.0', 'abc')).toBe(false);
  });

  it('у каждой записи версия появления корректна и не новее текущей версии проекта', () => {
    for (const [key, info] of Object.entries(FEATURES)) {
      expect(info.since, key).toMatch(/^\d+\.\d+\.\d+$/);
      const [a, b] = info.since.split('.').map(Number) as [number, number];
      const [c, d] = version.split('.').map(Number) as [number, number];
      expect(a * 1000 + b, key).toBeLessThanOrEqual(c * 1000 + d);
    }
  });

  it('у каждой нестабильной стадии есть ярлык', () => {
    for (const info of Object.values(FEATURES)) {
      if (info.stage !== 'stable') expect(STAGE_LABELS[info.stage]).toBeTruthy();
    }
  });
});
