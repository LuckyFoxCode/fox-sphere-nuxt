import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMBAT_ANIMS } from '../../shared/combat';
import { FEATURES, NEW_MINOR_STEPS, STAGE_LABELS, isNewFeature } from '../../shared/features';
import { ROLE_PASSIVES, type PassiveTier } from '../../shared/passives';
import {
  DEFAULT_HERO_ID,
  HERO_ASCENSION_COSTS,
  HEROES,
  ascensionStars,
  canAccessHero,
  canHeroAscend,
  findHeroByTerm,
  formatHeroNameWithAscension,
  getDefaultHero,
  getHeroById,
  getHeroSheet,
  getHeroStats,
  getReleasedHeroes,
  getShopHeroes,
  getUnlockedSkinTiers,
  isHeroReleased,
  isKnownHeroId,
  isRoleGrantedHero,
  isValidHeroSkinKey,
  nextAscensionCost,
  normalizeAscension,
  parseHeroReleasesJson,
  parseHeroReleaseUpdate,
  resolveHeroSkinKey,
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

  it('у покупных героев цена положительная, у ролевых и сабских — 0', () => {
    for (const hero of HEROES.slice(1)) {
      if (hero.access === 'all') expect(hero.price, hero.id).toBeGreaterThan(0);
      else expect(hero.price, hero.id).toBe(0);
    }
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

  it('все картинки героя лежат в public/, в том числе листы боя и эволюции', () => {
    for (const hero of HEROES) {
      for (const sheet of sheetsOf(hero)) {
        expect(existsSync(resolve(root, 'public', sheet.path)), sheet.path).toBe(true);
      }
      for (const anim of COMBAT_ANIMS) {
        const path = `public/assets/heroes/${hero.id}/${anim}.webp`;
        expect(existsSync(resolve(root, path)), path).toBe(true);
      }
      for (const evo of hero.evolutions ?? []) {
        for (const anim of COMBAT_ANIMS) {
          const path = `public/assets/heroes/${hero.id}/${evo.suffix}/${anim}.webp`;
          expect(existsSync(resolve(root, path)), path).toBe(true);
        }
      }
    }
  });

  it('доступ, релизы, эволюции и скины работают корректно', () => {
    expect(getReleasedHeroes().every((h) => h.released)).toBe(true);
    expect(getShopHeroes().every((h) => h.released && h.access === 'all')).toBe(true);

    const subHero = getHeroById('fallen-king');
    const modHero = getHeroById('ogre');
    const botHero = getHeroById('orc');
    const normalHero = getHeroById('assassin');

    expect(isRoleGrantedHero(subHero)).toBe(true);
    expect(isRoleGrantedHero(normalHero)).toBe(false);

    expect(canAccessHero(normalHero, {})).toBe(true);
    expect(canAccessHero(subHero, {})).toBe(false);
    expect(canAccessHero(subHero, { isSubscriber: true })).toBe(true);
    expect(canAccessHero(subHero, { isBroadcaster: true })).toBe(true);
    expect(canAccessHero(modHero, {})).toBe(false);
    expect(canAccessHero(modHero, { isMod: true })).toBe(true);
    expect(canAccessHero(botHero, {})).toBe(false);
    expect(canAccessHero(botHero, { isBot: true })).toBe(true);

    const valkyrie = getHeroById('valkyrie');
    expect(getUnlockedSkinTiers(valkyrie, 1)).toEqual([1]);
    expect(getUnlockedSkinTiers(valkyrie, 15)).toEqual([1, 15]);
    expect(getUnlockedSkinTiers(valkyrie, 50)).toEqual([1, 15, 50]);

    expect(resolveHeroSkinKey('assassin', 50)).toBe('assassin');
    expect(resolveHeroSkinKey('valkyrie', 1)).toBe('valkyrie');
    expect(resolveHeroSkinKey('valkyrie', 15)).toBe('valkyrie/lv15');
    expect(resolveHeroSkinKey('valkyrie', 50)).toBe('valkyrie/lv50');
    expect(resolveHeroSkinKey('valkyrie', 50, 15)).toBe('valkyrie/lv15');
    expect(resolveHeroSkinKey('valkyrie', 50, 1)).toBe('valkyrie');
    // Нельзя выбрать ещё закрытый скин — откатывается на максимальный открытый
    expect(resolveHeroSkinKey('valkyrie', 10, 50)).toBe('valkyrie');

    expect(getHeroSheet(valkyrie, 'idle', 'valkyrie/lv15').path).toBe('assets/heroes/valkyrie/lv15/idle.webp');
    expect(getHeroSheet(valkyrie, 'walking', 'valkyrie/lv50').path).toBe('assets/heroes/valkyrie/lv50/walking.webp');
    expect(getHeroSheet(valkyrie, 'idle').path).toBe('assets/heroes/valkyrie/idle.webp');

    expect(isValidHeroSkinKey('valkyrie')).toBe(true);
    expect(isValidHeroSkinKey('valkyrie/lv15')).toBe(true);
    expect(isValidHeroSkinKey('valkyrie/lv99')).toBe(false);
    expect(isValidHeroSkinKey('assassin/lv15')).toBe(false);
    expect(isValidHeroSkinKey('unknown/lv15')).toBe(false);
    expect(isValidHeroSkinKey('valkyrie/lv15/extra')).toBe(false);

    // Переопределения видимости из админки (SystemState.releasedHeroes)
    expect(parseHeroReleasesJson(null)).toEqual({});
    expect(parseHeroReleasesJson('bad json')).toEqual({});
    expect(parseHeroReleasesJson('[]')).toEqual({});
    expect(parseHeroReleasesJson('{"valkyrie":true,"unknown":true,"golem":"yes"}')).toEqual({ valkyrie: true });

    expect(parseHeroReleaseUpdate({ id: 'valkyrie', released: true })).toEqual({ id: 'valkyrie', released: true });
    expect(parseHeroReleaseUpdate({ id: 'assassin', released: false })).toBeNull();
    expect(parseHeroReleaseUpdate({ id: 'unknown', released: true })).toBeNull();
    expect(parseHeroReleaseUpdate({ id: 'valkyrie', released: 'yes' })).toBeNull();
    expect(parseHeroReleaseUpdate(null)).toBeNull();

    expect(isHeroReleased(valkyrie)).toBe(false);
    expect(isHeroReleased(valkyrie, { valkyrie: true })).toBe(true);
    expect(getReleasedHeroes({ valkyrie: true }).some((h) => h.id === 'valkyrie')).toBe(true);
    expect(getShopHeroes({ valkyrie: true }).some((h) => h.id === 'valkyrie')).toBe(true);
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

  it('возвышение (★ / ★★) доступно только 6 базовым героям и усиливает HP/ATK/DEF без скорости', () => {
    const ascendable = HEROES.filter((h) => canHeroAscend(h)).map((h) => h.id);
    expect(ascendable).toEqual(['assassin', 'robber', 'thug', 'goblin-male', 'goblin-female', 'chief-goblin']);

    expect(normalizeAscension(undefined)).toBe(0);
    expect(normalizeAscension(1)).toBe(1);
    expect(normalizeAscension(2)).toBe(2);
    expect(normalizeAscension(99)).toBe(0);

    expect(ascensionStars(0)).toBe('');
    expect(ascensionStars(1)).toBe('★');
    expect(ascensionStars(2)).toBe('★★');
    expect(formatHeroNameWithAscension('Thug', 0)).toBe('Thug');
    expect(formatHeroNameWithAscension('Thug', 1)).toBe('Thug ★');
    expect(formatHeroNameWithAscension('Thug', 2)).toBe('Thug ★★');

    expect(nextAscensionCost(0)).toBe(HERO_ASCENSION_COSTS[1]);
    expect(nextAscensionCost(1)).toBe(HERO_ASCENSION_COSTS[2]);
    expect(nextAscensionCost(2)).toBeNull();

    const base = getHeroStats('assassin', 50, 0);
    const star1 = getHeroStats('assassin', 50, 1);
    const star2 = getHeroStats('assassin', 50, 2);
    expect(star1.health).toBeGreaterThan(base.health);
    expect(star2.health).toBeGreaterThan(star1.health);
    expect(star2.attack).toBeGreaterThan(star1.attack);
    expect(star2.defense).toBeGreaterThan(star1.defense);
    expect(star2.speed).toBe(base.speed);

    // Не-базовый герой (эволюционный/сабский) не меняется от ascension
    expect(getHeroStats('valkyrie', 50, 2)).toEqual(getHeroStats('valkyrie', 50, 0));
  });
});

describe('функции и ярлыки', () => {
  const version = (JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { version: string }).version;

  it('NEW горит на версии появления и ещё три минора, потом гаснет', () => {
    expect(NEW_MINOR_STEPS).toBe(4);
    expect(isNewFeature('0.2.0', '0.2.0')).toBe(true);
    expect(isNewFeature('0.2.0', '0.2.7')).toBe(true);
    expect(isNewFeature('0.2.0', '0.5.3')).toBe(true);
    expect(isNewFeature('0.2.0', '0.6.0')).toBe(false);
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

describe('короткие описания пассивок классов', () => {
  it('отдают непустые строки для всех классов, ступеней и локалей', () => {
    const locales = ['ru', 'en', 'uk'] as const;
    const tiers: readonly PassiveTier[] = [1, 2, 3];
    for (const passive of Object.values(ROLE_PASSIVES)) {
      for (const loc of locales) {
        expect(passive.shortNonCombat[loc].length).toBeGreaterThan(0);
        for (const tier of tiers) {
          expect(passive.short1v1(tier, loc).length).toBeGreaterThan(0);
          expect(passive.shortRaid(tier, loc).length).toBeGreaterThan(0);
        }
      }
    }
  });
});
