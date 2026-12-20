// Переключить вид плеера музыки (`full` | `minimal`). Оверлей подхватывает за несколько секунд.
import { parseMusicModeUpdate } from '../../../../shared/widgets';

export default defineAdminHandler(async (event) => {
  const mode = parseMusicModeUpdate(await readBody(event));
  if (!mode) {
    throw createError({ statusCode: 400, statusMessage: 'Bad music mode', data: { error: 'Такого вида плеера нет.' } });
  }
  await setMusicMode(mode);
  return { ok: true, mode };
});
