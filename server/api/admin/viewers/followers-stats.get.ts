// Динамика фолловеров канала за выбранный период: общее число («было → стало»), приходы и отписки по дням.
import { buildFollowerSeries, parseFollowerPeriod, type AdminFollowerStats } from '../../../../shared/followers';

export default defineAdminHandler(async (event): Promise<AdminFollowerStats> => {
  const period = parseFollowerPeriod(getQuery(event).period);
  const [followers, snapshots, state] = await Promise.all([
    prisma.channelFollower.findMany({ select: { followedAt: true, unfollowedAt: true } }),
    prisma.followerSnapshot.findMany({ orderBy: { day: 'asc' } }),
    prisma.systemState.findUnique({ where: { id: 1 }, select: { followersSyncedAt: true } }),
  ]);

  const series = buildFollowerSeries(
    followers.map((row) => ({
      followedAt: row.followedAt.toISOString(),
      unfollowedAt: row.unfollowedAt ? row.unfollowedAt.toISOString() : null,
    })),
    snapshots.map((row) => ({
      day: row.day,
      total: row.total,
      gained: row.gained,
      lost: row.lost,
    })),
    period,
    Date.now(),
  );

  const activeFollowersCount = followers.reduce((sum, row) => sum + (row.unfollowedAt === null ? 1 : 0), 0);

  return {
    ...series,
    activeFollowersCount,
    lastSyncedAt: state?.followersSyncedAt?.toISOString() ?? null,
  };
});
