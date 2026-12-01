// Кто сейчас на сайте: зритель, админ или гость (user === null). Один запрос на всё приложение.
import type { ViewerSessionInfo } from '#shared/viewerSite';

export const useSiteUser = () => {
  const user = useState<ViewerSessionInfo['user']>('site-user', () => null);
  const loaded = useState('site-user-loaded', () => false);

  const load = async () => {
    try {
      user.value = (await $fetch<ViewerSessionInfo>('/api/me/session')).user;
    } catch {
      // Нет связи: показываем гостя, кнопка входа всё равно работает
      user.value = null;
    }
    loaded.value = true;
  };

  const logout = async () => {
    try {
      await $fetch('/api/me/logout', { method: 'POST' });
    } catch {
      useToast().add({ title: 'Не получилось выйти. Попробуйте ещё раз.', color: 'error', icon: 'i-lucide-triangle-alert' });
      return;
    }
    // Сессия админки отдельная: если вошёл и туда, на сайте он остаётся
    await load();
    await navigateTo('/');
  };

  return { user, loaded, load, logout };
};
