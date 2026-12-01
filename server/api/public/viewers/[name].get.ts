// Публичный профиль зрителя по нику: уровень, герои, ачивки, стрики и числа игр. Историю монет и баланс по
// операциям не отдаём. Скрытый и несуществующий зритель отвечают одинаково (404), чтобы скрытие нельзя было вычислить.
import { findViewerByName, type PublicViewerProfile } from '../../../../shared/viewerSite';

export default defineEventHandler(async (event): Promise<PublicViewerProfile> => {
  setHeader(event, 'cache-control', 'public, max-age=30');
  const found = findViewerByName(await viewerIndex(), getRouterParam(event, 'name') ?? '');
  const profile = found ? await publicProfile(found.id) : null;
  if (!profile) {
    throw createError({ statusCode: 404, statusMessage: 'Unknown viewer', data: { error: 'Такого зрителя нет.' } });
  }
  return profile;
});
