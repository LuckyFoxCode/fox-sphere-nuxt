import { parseExtUseHeroBody, type ExtUseHeroResponse } from '../../../shared/extension';

export default defineEventHandler(async (event): Promise<ExtUseHeroResponse> => {
  setHeader(event, 'cache-control', 'no-store');
  const user = requireTwitchExtMutation(event);
  const body = parseExtUseHeroBody(await readBody(event).catch(() => null));
  if (!body) throw extError(400, 'INVALID_REQUEST', 'Invalid heroId.');

  return forwardExtHeroAction<ExtUseHeroResponse>({
    action: 'use-hero',
    twitchId: user.userId,
    isBroadcaster: user.isBroadcaster,
    heroId: body.heroId,
  });
});
