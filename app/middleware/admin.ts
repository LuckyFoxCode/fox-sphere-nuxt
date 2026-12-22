// Переходы внутри админки: без входа показываем /admin/login. Данные защищает сервер (server/api/admin),
// это только чтобы не открывать пустые страницы.
export default defineNuxtRouteMiddleware(async () => {
  try {
    const session = await $fetch<{ login: string; displayName?: string; avatar?: string }>('/api/admin/session');
    useAdminLogin().value = session.login;
    useAdminProfile().value = {
      login: session.login,
      displayName: session.displayName || session.login,
      avatar: session.avatar ?? '',
    };
  } catch {
    return navigateTo('/admin/login');
  }
});
