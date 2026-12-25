// Базовый слой «Живой мир»: сезон, фаза суток и интенсивность. Без входа, как /api/seasons и /api/widgets.
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store');
  return getWorldSettings();
});
