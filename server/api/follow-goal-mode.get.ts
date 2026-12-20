// Вид виджета Follow Goal (`full` | `minimal`). Без входа, как и /api/header-mode: оверлей в OBS — браузер без сессии админки.
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store');
  return { mode: await getFollowGoalMode() };
});
