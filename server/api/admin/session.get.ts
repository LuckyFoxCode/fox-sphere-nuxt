export default defineAdminHandler(async (_event, admin) => {
  const known = await prisma.viewer.findUnique({ where: { twitchId: admin.twitchId }, select: { username: true } });
  return {
    login: admin.login,
    displayName: known?.username || admin.login,
    avatar: await avatarFor(admin.twitchId),
  };
});
