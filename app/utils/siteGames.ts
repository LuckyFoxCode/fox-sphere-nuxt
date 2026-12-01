// Игры для сайта: те же карточки и числа, что в админке (всё берётся из shared/), но без ссылок в админку.
import { siteLinkFor } from '#shared/viewerSite';
import { adminGames, type AdminGame } from '~/utils/adminGames';

export const siteGames = (prefix: string): AdminGame[] =>
  adminGames(prefix).map((game) => ({
    ...game,
    links: game.links.flatMap((link) => {
      const to = siteLinkFor(link.to);
      return to ? [{ ...link, to }] : [];
    }),
  }));
