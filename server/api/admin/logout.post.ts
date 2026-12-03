// Выход из админки: гасит cookie админки и зрительскую cookie того же аккаунта, чтобы на сайте не оставалось раздвоения.
export default defineAdminHandler(async (event) => {
  const [viewer, admin] = await Promise.all([getViewer(event), getAdmin(event)]);
  await destroyAdminSession(event);
  if (viewer && (!admin || viewer.twitchId === admin.twitchId)) await destroyViewerSession(event);
  return { ok: true };
});
