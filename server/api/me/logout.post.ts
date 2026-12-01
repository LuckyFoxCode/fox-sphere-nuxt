// Выход с сайта: гасит cookie зрителя. Если это тот же человек, что вошёл в админку (стример входит в обе
// сразу), выходит и из админки. Админку другого аккаунта не трогает.
export default defineEventHandler(async (event) => {
  if (!isSameOrigin(event)) throw createError({ statusCode: 403, statusMessage: 'Forbidden origin' });
  setHeader(event, 'cache-control', 'no-store');
  const [viewer, admin] = await Promise.all([getViewer(event), getAdmin(event)]);
  await destroyViewerSession(event);
  if (admin && (!viewer || viewer.twitchId === admin.twitchId)) await destroyAdminSession(event);
  return { ok: true };
});
