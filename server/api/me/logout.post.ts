// Выход с сайта: гасит cookie зрителя. Сессию админки не трогает, у неё свой выход.
export default defineEventHandler(async (event) => {
  if (!isSameOrigin(event)) throw createError({ statusCode: 403, statusMessage: 'Forbidden origin' });
  setHeader(event, 'cache-control', 'no-store');
  await destroyViewerSession(event);
  return { ok: true };
});
