import { parseCounterRequest } from '../../../../shared/admin';

export default defineAdminHandler(async (event) => {
  const request = parseCounterRequest(await readBody(event));
  if (!request) throw createError({ statusCode: 400, statusMessage: 'Bad counter request' });
  return callBot<{ ok: true }>('/counter', request);
});
