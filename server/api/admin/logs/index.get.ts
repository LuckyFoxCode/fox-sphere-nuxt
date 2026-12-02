import { ERROR_SOURCES, type AdminErrorLog, type ErrorLevel, type ErrorSource } from '../../../../shared/errorLog';

// Последние ошибки бота и сайта. ?source=bot|web — только оттуда; ?limit — сколько строк (до 200, по умолчанию 100)
export default defineAdminHandler(async (event): Promise<AdminErrorLog> => {
  const query = getQuery(event);
  const source = ERROR_SOURCES.find((item) => item === query.source);
  const limit = Math.min(200, Math.max(1, Number(query.limit) || 100));
  const where = source ? { source } : {};
  const [rows, total, last24h] = await Promise.all([
    prisma.errorLog.findMany({ where, orderBy: { lastAt: 'desc' }, take: limit }),
    prisma.errorLog.count({ where }),
    prisma.errorLog.count({ where: { ...where, lastAt: { gte: new Date(Date.now() - 86_400_000) } } }),
  ]);
  return {
    total,
    last24h,
    rows: rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      lastAt: row.lastAt.toISOString(),
      source: row.source as ErrorSource,
      level: row.level as ErrorLevel,
      place: row.place,
      message: row.message,
      stack: row.stack,
      count: row.count,
    })),
  };
});
