// Что нужно публичным страницам сайта (команды, игры): префикс, язык бота, имена включённых текстовых команд.
// Без входа. Ответ собран по списку полей в shared/viewerSite.ts, тексты ответов и настройки команд сюда не попадают.
import type { PublicInfo } from '../../../shared/viewerSite';
import { publicTextCommands } from '../../../shared/viewerSite';

export default defineEventHandler(async (event): Promise<PublicInfo> => {
  setHeader(event, 'cache-control', 'public, max-age=60');
  return memo('public-info', 60_000, async () => {
    const [rows, botLang] = await Promise.all([
      prisma.textCommand.findMany({ orderBy: [{ name: 'asc' }, { lang: 'asc' }] }),
      getBotLang(),
    ]);
    const byName = Map.groupBy(rows, (row) => row.name);
    return {
      prefix: commandPrefix(),
      botLang,
      textCommands: publicTextCommands([...byName.values()].map((group) => toAdminCommand(group, botLang))),
    };
  });
});
