// Выбранный набор цветов админки; null — в базе ничего не выбрано, берётся первый набор.
export default defineAdminHandler(async () => ({ palette: await getAdminPalette() }));
