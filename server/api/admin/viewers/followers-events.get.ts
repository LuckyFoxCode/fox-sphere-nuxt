// Подробности по выбранному отрезку на графике динамики: кто подписался и кто отписался за эти дни.
import { parseUtcDay, type AdminFollowerEvents } from '../../../../shared/followers';

const DAY_MS = 86_400_000;

export default defineAdminHandler(async (event): Promise<AdminFollowerEvents> => {
  const query = getQuery(event);
  const from = parseUtcDay(query.from);
  const to = parseUtcDay(query.to ?? query.from);
  if (!from || !to || from > to) {
    throw createError({ statusCode: 400, statusMessage: 'Неверный диапазон дат' });
  }

  const start = new Date(`${from}T00:00:00.000Z`);
  const endExclusive = new Date(Date.parse(`${to}T00:00:00.000Z`) + DAY_MS);

  const [followed, unfollowed] = await Promise.all([
    prisma.channelFollower.findMany({
      where: { followedAt: { gte: start, lt: endExclusive } },
      orderBy: { followedAt: 'desc' },
    }),
    prisma.channelFollower.findMany({
      where: { unfollowedAt: { gte: start, lt: endExclusive } },
      orderBy: { unfollowedAt: 'desc' },
    }),
  ]);

  const ids = [...new Set([...followed.map((r) => r.twitchId), ...unfollowed.map((r) => r.twitchId)])];
  const viewers = ids.length
    ? await prisma.viewer.findMany({
        where: { twitchId: { in: ids } },
        select: { id: true, twitchId: true },
      })
    : [];
  const viewerIdByTwitch = new Map(viewers.map((v) => [v.twitchId, v.id]));

  const toPerson = (row: (typeof followed)[number]) => ({
    username: row.username,
    viewerId: viewerIdByTwitch.get(row.twitchId) ?? null,
    followedAt: row.followedAt.toISOString(),
    unfollowedAt: row.unfollowedAt ? row.unfollowedAt.toISOString() : null,
  });

  return {
    from,
    to,
    followed: followed.map(toPerson),
    unfollowed: unfollowed.map(toPerson),
  };
});
