export default defineAdminHandler(async (event) => {
  const body = await readBody<Record<string, unknown>>(event);
  return callBot('/music', body ?? {});
});
