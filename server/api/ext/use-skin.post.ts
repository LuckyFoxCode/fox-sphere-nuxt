import { parseExtUseSkinBody, type ExtUseSkinResponse } from '../../../shared/extension';

export default defineEventHandler(async (event): Promise<ExtUseSkinResponse> => {
  setHeader(event, 'cache-control', 'no-store');
  const user = requireTwitchExtMutation(event);
  const body = parseExtUseSkinBody(await readBody(event).catch(() => null));
  if (!body) throw extError(400, 'INVALID_REQUEST', 'Invalid skinTier or heroId.');

  return forwardExtHeroAction<ExtUseSkinResponse>({
    action: 'use-skin',
    twitchId: user.userId,
    isBroadcaster: user.isBroadcaster,
    skinTier: body.skinTier,
    ...(body.heroId ? { heroId: body.heroId } : {}),
  });
});
