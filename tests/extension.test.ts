import { createHmac, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  isAllowedExtOrigin,
  parseExtAscendHeroBody,
  parseExtBotActionRequest,
  parseExtBuyFruitBody,
  parseExtBuyHeroBody,
  parseExtUseHeroBody,
  parseExtUseSkinBody,
} from '../shared/extension';
import { verifyTwitchExtJwt } from '../server/utils/twitch-ext-auth';

const FAKE_SECRET_B64 = randomBytes(32).toString('base64');

const signJwt = (
  payload: Record<string, unknown>,
  secretB64: string = FAKE_SECRET_B64,
  header: Record<string, unknown> = { alg: 'HS256', typ: 'JWT' },
): string => {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', Buffer.from(secretB64, 'base64'))
    .update(`${h}.${p}`)
    .digest('base64url');
  return `${h}.${p}.${sig}`;
};

describe('shared/extension parsers', () => {
  it('разбирает buy-hero и use-hero', () => {
    expect(parseExtBuyHeroBody({ heroId: 'robber' })).toEqual({ heroId: 'robber' });
    expect(parseExtUseHeroBody({ heroId: '  goblin-male  ' })).toEqual({ heroId: 'goblin-male' });
    expect(parseExtBuyHeroBody(null)).toBeNull();
    expect(parseExtBuyHeroBody([])).toBeNull();
    expect(parseExtBuyHeroBody({ heroId: '' })).toBeNull();
    expect(parseExtBuyHeroBody({ heroId: '../bad' })).toBeNull();
    expect(parseExtBuyHeroBody({ heroId: 123 })).toBeNull();
  });

  it('разбирает buy-fruit и ascend-hero', () => {
    expect(parseExtBuyFruitBody(undefined)).toEqual({});
    expect(parseExtBuyFruitBody(null)).toEqual({});
    expect(parseExtBuyFruitBody({})).toEqual({});
    expect(parseExtBuyFruitBody({ heroId: '' })).toEqual({});
    expect(parseExtBuyFruitBody({ heroId: null })).toEqual({});
    expect(parseExtBuyFruitBody({ heroId: 'thug' })).toEqual({ heroId: 'thug' });
    expect(parseExtBuyFruitBody({ heroId: 'BAD!' })).toBeNull();
    expect(parseExtBuyFruitBody('nope')).toBeNull();
    expect(parseExtAscendHeroBody({ heroId: 'assassin' })).toEqual({ heroId: 'assassin' });
  });

  it('разбирает use-skin', () => {
    expect(parseExtUseSkinBody({ skinTier: null })).toEqual({ skinTier: null });
    expect(parseExtUseSkinBody({ skinTier: 15 })).toEqual({ skinTier: 15 });
    expect(parseExtUseSkinBody({ heroId: 'valkyrie', skinTier: 50 })).toEqual({ heroId: 'valkyrie', skinTier: 50 });
    expect(parseExtUseSkinBody({})).toBeNull();
    expect(parseExtUseSkinBody({ skinTier: 0 })).toBeNull();
    expect(parseExtUseSkinBody({ skinTier: 1.5 })).toBeNull();
    expect(parseExtUseSkinBody({ skinTier: '15' })).toBeNull();
    expect(parseExtUseSkinBody({ heroId: 'BAD!', skinTier: 15 })).toBeNull();
    expect(parseExtUseSkinBody(null)).toBeNull();
  });

  it('разбирает внутренний запрос бота parseExtBotActionRequest', () => {
    expect(
      parseExtBotActionRequest({ action: 'buy-hero', twitchId: '123', isBroadcaster: false, heroId: 'robber' }),
    ).toEqual({ action: 'buy-hero', twitchId: '123', isBroadcaster: false, heroId: 'robber' });

    expect(
      parseExtBotActionRequest({ action: 'use-hero', twitchId: '123', isBroadcaster: true, heroId: 'robber' }),
    ).toEqual({ action: 'use-hero', twitchId: '123', isBroadcaster: true, heroId: 'robber' });

    expect(
      parseExtBotActionRequest({ action: 'buy-fruit', twitchId: '123', isBroadcaster: false }),
    ).toEqual({ action: 'buy-fruit', twitchId: '123', isBroadcaster: false });

    expect(
      parseExtBotActionRequest({ action: 'ascend-hero', twitchId: '123', isBroadcaster: false, heroId: 'thug' }),
    ).toEqual({ action: 'ascend-hero', twitchId: '123', isBroadcaster: false, heroId: 'thug' });

    expect(
      parseExtBotActionRequest({ action: 'use-skin', twitchId: '123', isBroadcaster: false, skinTier: null }),
    ).toEqual({ action: 'use-skin', twitchId: '123', isBroadcaster: false, skinTier: null });

    expect(parseExtBotActionRequest(null)).toBeNull();
    expect(parseExtBotActionRequest({ action: 'unknown', twitchId: '123', isBroadcaster: false })).toBeNull();
    expect(parseExtBotActionRequest({ action: 'buy-hero', twitchId: '', isBroadcaster: false, heroId: 'robber' })).toBeNull();
    expect(parseExtBotActionRequest({ action: 'buy-hero', twitchId: '123', isBroadcaster: 'yes', heroId: 'robber' })).toBeNull();
    expect(parseExtBotActionRequest({ action: 'buy-hero', twitchId: '123', isBroadcaster: false })).toBeNull();
    expect(parseExtBotActionRequest({ action: 'use-hero', twitchId: '123', isBroadcaster: false })).toBeNull();
    expect(parseExtBotActionRequest({ action: 'buy-fruit', twitchId: '123', isBroadcaster: false, heroId: 'BAD' })).toBeNull();
    expect(parseExtBotActionRequest({ action: 'ascend-hero', twitchId: '123', isBroadcaster: false, heroId: 'BAD' })).toBeNull();
    expect(parseExtBotActionRequest({ action: 'use-skin', twitchId: '123', isBroadcaster: false })).toBeNull();
  });
});

describe('isAllowedExtOrigin', () => {
  it('пропускает домены Twitch Extensions и режет чужие', () => {
    expect(isAllowedExtOrigin('https://abc123def.ext-twitch.tv', false)).toBe(true);
    expect(isAllowedExtOrigin('http://abc123def.ext-twitch.tv', false)).toBe(false);
    expect(isAllowedExtOrigin('https://ext-twitch.tv', false)).toBe(false);
    expect(isAllowedExtOrigin('https://evil.ext-twitch.tv.attacker.com', false)).toBe(false);
    expect(isAllowedExtOrigin('https://twitch.tv', false)).toBe(false);
    expect(isAllowedExtOrigin(undefined, true)).toBe(false);
    expect(isAllowedExtOrigin('not-a-url', true)).toBe(false);
  });

  it('разрешает localhost только при allowLocalhost=true', () => {
    expect(isAllowedExtOrigin('http://localhost:8080', true)).toBe(true);
    expect(isAllowedExtOrigin('https://localhost:8080', true)).toBe(true);
    expect(isAllowedExtOrigin('http://127.0.0.1:5173', true)).toBe(true);
    expect(isAllowedExtOrigin('http://localhost:8080', false)).toBe(false);
  });
});

describe('verifyTwitchExtJwt', () => {
  const now = 1_700_000_000;

  it('принимает валидный JWT зрителя с user_id и без него', () => {
    const token = signJwt({
      exp: now + 300,
      channel_id: '999',
      opaque_user_id: 'U12345',
      user_id: '42',
      role: 'viewer',
    });
    expect(verifyTwitchExtJwt(token, { secret: FAKE_SECRET_B64, expectedChannelId: '999', nowSec: now })).toEqual({
      ok: true,
      claims: {
        opaqueUserId: 'U12345',
        userId: '42',
        channelId: '999',
        role: 'viewer',
        isBroadcaster: false,
        exp: now + 300,
      },
    });

    const anonToken = signJwt({
      exp: now + 300,
      channel_id: '999',
      opaque_user_id: 'A12345',
      role: 'viewer',
    });
    const anon = verifyTwitchExtJwt(anonToken, { secret: FAKE_SECRET_B64, nowSec: now });
    expect(anon.ok && anon.claims.userId).toBeNull();
  });

  it('помечает broadcaster', () => {
    const token = signJwt({
      exp: now + 60,
      channel_id: '999',
      opaque_user_id: 'U999',
      user_id: '999',
      role: 'broadcaster',
    });
    const res = verifyTwitchExtJwt(token, { secret: FAKE_SECRET_B64, nowSec: now });
    expect(res.ok && res.claims.isBroadcaster).toBe(true);
  });

  it('отклоняет просроченный, подделанный, с другим алгоритмом или чужим каналом JWT', () => {
    const expired = signJwt({ exp: now - 1, channel_id: '999', opaque_user_id: 'U1', role: 'viewer' });
    expect(verifyTwitchExtJwt(expired, { secret: FAKE_SECRET_B64, nowSec: now })).toEqual({ ok: false, reason: 'expired' });

    const wrongSecret = randomBytes(32).toString('base64');
    const valid = signJwt({ exp: now + 60, channel_id: '999', opaque_user_id: 'U1', role: 'viewer' });
    expect(verifyTwitchExtJwt(valid, { secret: wrongSecret, nowSec: now })).toEqual({
      ok: false,
      reason: 'invalid-signature',
    });

    expect(verifyTwitchExtJwt(valid, { secret: FAKE_SECRET_B64, expectedChannelId: '111', nowSec: now })).toEqual({
      ok: false,
      reason: 'wrong-channel',
    });

    const algNone = signJwt({ exp: now + 60, channel_id: '999', opaque_user_id: 'U1', role: 'viewer' }, FAKE_SECRET_B64, {
      alg: 'none',
      typ: 'JWT',
    });
    expect(verifyTwitchExtJwt(algNone, { secret: FAKE_SECRET_B64, nowSec: now })).toEqual({
      ok: false,
      reason: 'unsupported-alg',
    });

    expect(verifyTwitchExtJwt('not.a.valid.jwt', { secret: FAKE_SECRET_B64, nowSec: now })).toEqual({
      ok: false,
      reason: 'malformed',
    });
    expect(verifyTwitchExtJwt(valid, { secret: 'short', nowSec: now })).toEqual({
      ok: false,
      reason: 'invalid-secret',
    });
  });
});
