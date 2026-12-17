import {
  ERROR_LOG_VIEWS,
  ERROR_SOURCES,
  type AdminErrorLog,
  type ErrorLevel,
  type ErrorLogView,
  type ErrorSource,
} from '../../../../shared/errorLog';

// Последние ошибки бота и сайта.
// ?source=bot|web — только оттуда; ?view=open|archived|all (по умолчанию open); ?limit — до 200 (по умолчанию 100)
export default defineAdminHandler(async (event): Promise<AdminErrorLog> => {
  const query = getQuery(event);
  const source = ERROR_SOURCES.find((item) => item === query.source);
  const view: ErrorLogView = ERROR_LOG_VIEWS.find((item) => item === query.view) ?? 'open';
  const limit = Math.min(200, Math.max(1, Number(query.limit) || 100));
  const baseWhere = source ? { source } : {};
  const listWhere =
    view === 'open'
      ? { ...baseWhere, resolvedAt: null }
      : view === 'archived'
        ? { ...baseWhere, resolvedAt: { not: null } }
        : baseWhere;

  const [rows, openTotal, archivedTotal, last24h] = await Promise.all([
    prisma.errorLog.findMany({ where: listWhere, orderBy: { lastAt: 'desc' }, take: limit }),
    prisma.errorLog.count({ where: { ...baseWhere, resolvedAt: null } }),
    prisma.errorLog.count({ where: { ...baseWhere, resolvedAt: { not: null } } }),
    prisma.errorLog.count({ where: { ...baseWhere, resolvedAt: null, lastAt: { gte: new Date(Date.now() - 86_400_000) } } }),
  ]);

  return {
    total: openTotal + archivedTotal,
    openTotal,
    archivedTotal,
    last24h,
    currentVersion: useRuntimeConfig().public.appVersion,
    rows: rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      lastAt: row.lastAt.toISOString(),
      source: row.source as ErrorSource,
      level: row.level as ErrorLevel,
      place: row.place,
      message: row.message,
      stack: row.stack,
      version: row.version,
      resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
      count: row.count,
    })),
  };
});
