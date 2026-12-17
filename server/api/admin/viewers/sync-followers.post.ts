// Ручная сверка фолловеров канала с Twitch: проксирует запрос к внутреннему API бота.
export default defineAdminHandler(async () => {
  await callBot('/followers/sync', {});
  return { ok: true };
});
