import { parseTaskRequest } from '../../../../shared/admin';

export default defineAdminHandler(async (event) => {
  const request = parseTaskRequest(await readBody(event));
  if (!request) throw createError({ statusCode: 400, statusMessage: 'Bad task request' });
  return callBot<{ ok: true }>('/task', request);
});
