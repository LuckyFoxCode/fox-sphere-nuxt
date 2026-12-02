// Очистить журнал ошибок целиком (кнопка в админке просит подтверждение)
export default defineAdminHandler(async () => {
  const { count } = await prisma.errorLog.deleteMany({});
  return { deleted: count };
});
