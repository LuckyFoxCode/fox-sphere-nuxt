// Настройки зрителя. Пока одна: скрыть профиль (убирает из списков, топов и страницы /u/<ник>).
// Меняется только строка самого вошедшего: зритель ищется по twitchId из cookie.
export default defineEventHandler(async (event) => {
  if (!isSameOrigin(event)) throw createError({ statusCode: 403, statusMessage: 'Forbidden origin' });
  setHeader(event, 'cache-control', 'no-store');
  const twitchId = (await getViewer(event))?.twitchId ?? (await getAdmin(event))?.twitchId;
  if (!twitchId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });

  const body = await readBody<{ hideProfile?: unknown }>(event);
  if (typeof body?.hideProfile !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request', data: { error: 'Неверное значение.' } });
  }

  const { count } = await prisma.viewer.updateMany({ where: { twitchId }, data: { hideProfile: body.hideProfile } });
  // Не писал в чат: скрывать пока нечего
  if (count === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found', data: { error: 'Вас пока нет в базе: напишите в чат канала.' } });
  }
  forgetViewers();
  forgetMemo('viewers-');
  forgetMemo('public-economy-');
  return { ok: true, hideProfile: body.hideProfile };
});
