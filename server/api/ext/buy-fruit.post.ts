import { parseExtBuyFruitBody, type ExtBuyFruitResponse } from '../../../shared/extension';

export default defineEventHandler(async (event): Promise<ExtBuyFruitResponse> => {
  setHeader(event, 'cache-control', 'no-store');
  const user = requireTwitchExtMutation(event);
  const raw = await readBody(event).catch(() => ({}));
  const body = parseExtBuyFruitBody(raw);
  if (!body) throw extError(400, 'INVALID_REQUEST', 'Invalid request body.');

  return forwardExtHeroAction<ExtBuyFruitResponse>({
    action: 'buy-fruit',
    twitchId: user.userId,
    isBroadcaster: user.isBroadcaster,
    ...(body.heroId ? { heroId: body.heroId } : {}),
  });
});
