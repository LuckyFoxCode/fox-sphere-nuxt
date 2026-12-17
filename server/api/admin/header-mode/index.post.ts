// Переключить вид шапки общей сцены (`full` | `minimal`). Оверлей подхватывает за несколько секунд.
import { parseHeaderModeUpdate } from '../../../../shared/widgets';

export default defineAdminHandler(async (event) => {
  const mode = parseHeaderModeUpdate(await readBody(event));
  if (!mode) {
    throw createError({ statusCode: 400, statusMessage: 'Bad header mode', data: { error: 'Такого вида шапки нет.' } });
  }
  await setHeaderMode(mode);
  return { ok: true, mode };
});
