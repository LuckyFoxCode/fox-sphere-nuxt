// Изменить настройки базового слоя «Живой мир» (сезон, время суток, интенсивность).
import { parseWorldUpdate } from '../../../../shared/world';

export default defineAdminHandler(async (event) => {
  const update = parseWorldUpdate(await readBody(event));
  if (!update) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad world update',
      data: { error: 'Неверные настройки живого мира.' },
    });
  }
  return { ok: true, world: await setWorldSettings(update) };
});
