// Кто сейчас на сайте. Гость — не ошибка, а `user: null`: шапке страницы нужен ответ, а не 401 в консоли.
// twitchId наружу не отдаём.
import type { ViewerSessionInfo } from '../../../shared/viewerSite';

export default defineEventHandler(async (event): Promise<ViewerSessionInfo> => {
  setHeader(event, 'cache-control', 'no-store');
  const [viewer, admin] = await Promise.all([getViewer(event), getAdmin(event)]);
  if (viewer) {
    return {
      user: {
        login: viewer.login,
        displayName: viewer.displayName || viewer.login,
        avatar: viewer.avatar,
        isAdmin: admin?.twitchId === viewer.twitchId,
      },
    };
  }
  // Вошёл только в админку: на сайте он тот же человек
  if (admin) {
    // Имя с заглавными буквами берём из базы, если стример уже писал в чат; аватарку — из Twitch
    const known = await prisma.viewer.findUnique({ where: { twitchId: admin.twitchId }, select: { username: true } });
    return {
      user: {
        login: admin.login,
        displayName: known?.username || admin.login,
        avatar: await avatarFor(admin.twitchId),
        isAdmin: true,
      },
    };
  }
  return { user: null };
});
