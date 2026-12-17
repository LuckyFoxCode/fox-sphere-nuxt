// Отписавшиеся фолловеры канала: читаем из ChannelFollower и сопоставляем с Viewer для ссылки на профиль.
import type { AdminUnfollowedResponse } from '../../../../shared/followers';

export default defineAdminHandler(async (): Promise<AdminUnfollowedResponse> => {
  const [unfollowed, activeFollowersCount, state] = await Promise.all([
    prisma.channelFollower.findMany({
      where: { unfollowedAt: { not: null } },
      orderBy: { unfollowedAt: 'desc' },
    }),
    prisma.channelFollower.count({ where: { unfollowedAt: null } }),
    prisma.systemState.findUnique({ where: { id: 1 }, select: { followersSyncedAt: true } }),
  ]);

  const ids = unfollowed.map((row) => row.twitchId);
  const viewers = ids.length
    ? await prisma.viewer.findMany({
        where: { twitchId: { in: ids } },
        select: { id: true, twitchId: true },
      })
    : [];
  const viewerIdByTwitch = new Map(viewers.map((v) => [v.twitchId, v.id]));

  return {
    items: unfollowed.map((row) => ({
      username: row.username,
      viewerId: viewerIdByTwitch.get(row.twitchId) ?? null,
      followedAt: row.followedAt.toISOString(),
      unfollowedAt: row.unfollowedAt!.toISOString(),
    })),
    lastSyncedAt: state?.followersSyncedAt?.toISOString() ?? null,
    activeFollowersCount,
  };
});
