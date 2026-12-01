// Запомнить набор цветов админки: он общий для всех устройств, на оверлеи не влияет.
import { isAdminPaletteId } from '../../../../shared/adminPalette';

export default defineAdminHandler(async (event) => {
  const palette = (await readBody<{ palette?: unknown } | null>(event))?.palette;
  if (!isAdminPaletteId(palette)) {
    throw createError({ statusCode: 400, statusMessage: 'Bad palette', data: { error: 'Такого набора цветов нет.' } });
  }
  await setAdminPalette(palette);
  return { ok: true };
});
