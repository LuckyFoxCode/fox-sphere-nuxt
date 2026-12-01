// Вход зрителя на сайт. Прав у Twitch не просит и токен в базу не сохраняет.
// Возвращается на тот же Redirect URL, что и остальные входы (callback.get.ts).
export default defineEventHandler((event) => {
  if (!isViewerLoginConfigured()) return sendRedirect(event, '/me?error=setup');
  return startTwitchLogin(event, 'viewer');
});
