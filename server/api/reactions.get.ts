// Настройки реакций чата (звук, громкость, триггеры). Без входа: оверлей в OBS читает громкость и тумблер звука.
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store');
  return getReactionSettings();
});
