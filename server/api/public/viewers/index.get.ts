// Список зрителей для сайта: ник, уровень, монеты и метки. Скрытые не попадают в список, их число считается отдельно.
import { toPublicViewer, type PublicViewers } from '../../../../shared/viewerSite';

export default defineEventHandler(async (event): Promise<PublicViewers> => {
  setHeader(event, 'cache-control', 'public, max-age=30');
  return memo('viewers-list', 30_000, async () => {
    const rows = await prisma.viewer.findMany({ orderBy: { id: 'asc' } });
    const visible = rows.filter((row) => !row.hideProfile);
    return {
      viewers: visible.map((row) => toPublicViewer(row, process.env.TWITCH_USER_ID, process.env.TWITCH_BOT_ID)),
      hiddenCount: rows.length - visible.length,
    };
  });
});
