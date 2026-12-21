// Переключить вид виджета Follow Goal (`full` | `minimal`). Оверлей подхватывает за несколько секунд.
import { parseFollowGoalModeUpdate } from '../../../../shared/widgets';

export default defineAdminHandler(async (event) => {
  const mode = parseFollowGoalModeUpdate(await readBody(event));
  if (!mode) {
    throw createError({ statusCode: 400, statusMessage: 'Bad follow goal mode', data: { error: 'Такого вида виджета нет.' } });
  }
  await setFollowGoalMode(mode);
  return { ok: true, mode };
});
