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
  if (admin) return { user: { login: admin.login, displayName: admin.login, avatar: '', isAdmin: true } };
  return { user: null };
});
