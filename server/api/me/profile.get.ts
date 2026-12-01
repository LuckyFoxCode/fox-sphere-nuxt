// Свой профиль вошедшего: все свои цифры, флаг «скрыть профиль» и свои последние операции с монетами.
// Нужна сессия зрителя (или стримера из админки). Чужие данные отсюда получить нельзя: зритель ищется по twitchId из cookie.
import type { MeProfile } from '../../../shared/viewerSite';

export default defineEventHandler(async (event): Promise<MeProfile> => {
  setHeader(event, 'cache-control', 'no-store');
  const twitchId = (await getViewer(event))?.twitchId ?? (await getAdmin(event))?.twitchId;
  if (!twitchId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });

  const viewer = await prisma.viewer.findUnique({ where: { twitchId }, select: { id: true, hideProfile: true } });
  // Не писал в чат: в базе его ещё нет
  if (!viewer) return { profile: null, hideProfile: false, history: [] };

  const [profile, history] = await Promise.all([
    publicProfile(viewer.id),
    prisma.coinHistory.findMany({
      where: { viewerId: viewer.id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 2000,
    }),
  ]);
  return {
    profile,
    hideProfile: viewer.hideProfile,
    history: history.map(({ id, amount, reason, createdAt }) => ({ id, amount, reason, createdAt: createdAt.toISOString() })),
  };
});
