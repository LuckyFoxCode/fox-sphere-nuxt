import { parseExtBuyHeroBody, type ExtBuyHeroResponse } from '../../../shared/extension';

export default defineEventHandler(async (event): Promise<ExtBuyHeroResponse> => {
  setHeader(event, 'cache-control', 'no-store');
  const user = requireTwitchExtMutation(event);
  const body = parseExtBuyHeroBody(await readBody(event).catch(() => null));
  if (!body) throw extError(400, 'INVALID_REQUEST', 'Invalid heroId.');

  return forwardExtHeroAction<ExtBuyHeroResponse>({
    action: 'buy-hero',
    twitchId: user.userId,
    isBroadcaster: user.isBroadcaster,
    heroId: body.heroId,
  });
});
