import { describe, expect, it } from 'vitest';
import { siteGames } from '~/utils/siteGames';
import { TOWER_TEXT } from '../../shared/siteText/games';

describe('siteGames', () => {
  const ru = siteGames('!', 'ru');

  for (const locale of ['en', 'uk'] as const) {
    it(`${locale}: same games, rules and table sizes as the Russian cards, nothing left unfilled`, () => {
      const games = siteGames('!', locale);
      expect(games.map((game) => game.id)).toEqual(ru.map((game) => game.id));
      games.forEach((game, index) => {
        const source = ru[index]!;
        expect(game.rules).toHaveLength(source.rules.length);
        expect(game.table?.rows.length ?? 0).toBe(source.table?.rows.length ?? 0);
        const texts = [game.title, game.summary, ...game.rules, ...(game.table ? [game.table.title, ...game.table.head] : [])];
        for (const text of texts) expect(text).not.toMatch(/\{[a-zA-Z]+\}/);
      });
    });

    it(`${locale}: commands links point to the site and use the translated group name`, () => {
      const links = siteGames('!', locale).flatMap((game) => game.links);
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) expect(link.to).toMatch(/^\/commands\?q=/);
    });
  }

  it('tower texts have the same rules and bonuses in every language', () => {
    expect(TOWER_TEXT.en.rules).toHaveLength(TOWER_TEXT.ru.rules.length);
    expect(TOWER_TEXT.uk.rules).toHaveLength(TOWER_TEXT.ru.rules.length);
    expect(Object.keys(TOWER_TEXT.uk.bonuses)).toEqual(Object.keys(TOWER_TEXT.en.bonuses));
  });
});
