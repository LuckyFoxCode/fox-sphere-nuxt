// Экономика канала для сайта (?period=7|30|all): обороты, причины и топ-10. Без входа, кэш на минуту.
// Скрытые зрители в топе стоят безымянно, а ссылок на профили и номеров в базе в ответе нет.
import { parseEconomyPeriod } from '../../../shared/economyStats';
import { toPublicTop, type PublicEconomy } from '../../../shared/viewerSite';

export default defineEventHandler(async (event): Promise<PublicEconomy> => {
  setHeader(event, 'cache-control', 'public, max-age=60');
  const period = parseEconomyPeriod(getQuery(event).period);
  return memo(`public-economy-${period}`, 60_000, async () => {
    const [data, hidden] = await Promise.all([
      loadEconomy(period, 10),
      prisma.viewer.findMany({ where: { hideProfile: true }, select: { id: true } }),
    ]);
    const hiddenIds = new Set(hidden.map((viewer) => viewer.id));
    return { ...data, topEarned: toPublicTop(data.topEarned, hiddenIds), topSpent: toPublicTop(data.topSpent, hiddenIds) };
  });
});
