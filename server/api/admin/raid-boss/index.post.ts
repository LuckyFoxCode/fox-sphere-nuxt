import { parseRaidBossRequest } from '../../../../shared/admin';

export default defineAdminHandler(async (event) => {
  const request = parseRaidBossRequest(await readBody(event));
  if (!request) throw createError({ statusCode: 400, statusMessage: 'Bad raid boss request' });
  return callBot<{ ok: true }>('/raid-boss', request);
});
