import { parseExtAscendHeroBody, type ExtAscendHeroResponse } from '../../../shared/extension';

export default defineEventHandler(async (event): Promise<ExtAscendHeroResponse> => {
  setHeader(event, 'cache-control', 'no-store');
  const user = requireTwitchExtMutation(event);
  const raw = await readBody(event).catch(() => ({}));
  const body = parseExtAscendHeroBody(raw);
  if (!body) throw extError(400, 'INVALID_REQUEST', 'Invalid request body.');

  return forwardExtHeroAction<ExtAscendHeroResponse>({
    action: 'ascend-hero',
    twitchId: user.userId,
    isBroadcaster: user.isBroadcaster,
    ...(body.heroId ? { heroId: body.heroId } : {}),
  });
});
