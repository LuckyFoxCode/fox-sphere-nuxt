// Обновить настройки реакций чата (звук, громкость, эмоуты канала и триггеры 6 групп).
import { parseReactionSettingsUpdate } from '../../../../shared/reactions';

export default defineAdminHandler(async (event) => {
  const next = parseReactionSettingsUpdate(await readBody(event));
  if (!next) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad reactions settings',
      data: { error: 'Неверный формат настроек реакций.' },
    });
  }
  return { ok: true, reactions: await setReactionSettings(next) };
});
