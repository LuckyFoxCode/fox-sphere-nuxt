// Круглое превью героя в карточках: для эволюционного скина берётся первый кадр idle нужной стадии,
// иначе «вид спереди» (portrait), а без него — первый кадр idle.
import { getHeroById, getHeroSheet, type HeroDefinition } from '#shared/heroes';

export const buildPortraitStyle = (hero: HeroDefinition, skinKey?: string | null): Record<string, string> => {
  const sheet = skinKey && skinKey !== hero.id ? getHeroSheet(hero, 'idle', skinKey) : (hero.portrait ?? hero.idle);
  return {
    backgroundImage: `url('/${sheet.path}')`,
    backgroundSize: `${sheet.columns * 100}% ${sheet.rows * 100}%`,
    backgroundPosition: '0 0',
    backgroundRepeat: 'no-repeat',
  };
};

export const buildHeroPortraitStyle = (heroId: string, skinKey?: string | null): Record<string, string> =>
  buildPortraitStyle(getHeroById(heroId), skinKey);
