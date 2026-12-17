import { parseErrorLogArchiveRequest } from '../../../../shared/errorLog';

// Отправить запись журнала в архив или вернуть обратно в открытые
export default defineAdminHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'));
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid log id' });
  }
  const request = parseErrorLogArchiveRequest(await readBody(event));
  if (!request) {
    throw createError({ statusCode: 400, statusMessage: 'Bad archive request' });
  }
  const existing = await prisma.errorLog.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Log entry not found' });
  }
  const resolvedAt = request.archived ? new Date() : null;
  await prisma.errorLog.update({ where: { id }, data: { resolvedAt } });
  return { id, resolvedAt: resolvedAt ? resolvedAt.toISOString() : null };
});
