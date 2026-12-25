// Открыть или скрыть героя в каталоге и магазине без перезапуска и деплоя.
import { parseHeroReleaseUpdate } from '../../../../shared/heroes';

export default defineAdminHandler(async (event) => {
  const update = parseHeroReleaseUpdate(await readBody(event));
  if (!update) {
    throw createError({ statusCode: 400, statusMessage: 'Bad hero release update', data: { error: 'Такого героя нет.' } });
  }
  return { ok: true, releases: await setHeroRelease(update.id, update.released) };
});
