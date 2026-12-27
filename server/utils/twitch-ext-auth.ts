// Проверка Twitch Extension JWT (`HS256`) через встроенный `node:crypto` + лимит мутаций по twitchId.
// Важно: `TWITCH_EXT_SECRET` из Twitch Developer Console приходит в base64 — ключ HMAC декодируется через Buffer.from(..., 'base64').
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { H3Event } from 'h3';
import type {
  ExtBotActionRequest,
  ExtBotActionResult,
  ExtErrorCode,
  ExtErrorDetails,
  ExtErrorResponse,
} from '../../shared/extension';
import { createRateLimiter } from '../../shared/rateLimit';

export type TwitchExtRole = 'broadcaster' | 'moderator' | 'viewer' | 'external';

export type TwitchExtClaims = {
  opaqueUserId: string;
  userId: string | null;
  channelId: string;
  role: TwitchExtRole;
  isBroadcaster: boolean;
  exp: number;
};

export type TwitchExtUserClaims = Omit<TwitchExtClaims, 'userId'> & {
  userId: string;
};

export type VerifyJwtResult =
  | { ok: true; claims: TwitchExtClaims }
  | { ok: false; reason: 'invalid-secret' | 'malformed' | 'unsupported-alg' | 'invalid-signature' | 'expired' | 'wrong-channel' | 'invalid-claims' };

const ALLOWED_ROLES: ReadonlySet<string> = new Set(['broadcaster', 'moderator', 'viewer', 'external']);

const decodeBase64UrlJson = (segment: string): Record<string, unknown> | null => {
  if (!segment || !/^[A-Za-z0-9_-]+$/.test(segment)) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

export const verifyTwitchExtJwt = (
  token: string,
  options: { secret: string; expectedChannelId?: string; nowSec?: number },
): VerifyJwtResult => {
  const secretStr = options.secret.trim();
  if (!secretStr) return { ok: false, reason: 'invalid-secret' };
  const key = Buffer.from(secretStr, 'base64');
  // Секрет расширения Twitch — 32 байта (44 символа base64); отсекаем пустые и слишком короткие строки
  if (key.length < 16) return { ok: false, reason: 'invalid-secret' };

  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'malformed' };
  const [headerB64, payloadB64, signatureB64] = parts as [string, string, string];

  const header = decodeBase64UrlJson(headerB64);
  if (!header) return { ok: false, reason: 'malformed' };
  if (header.alg !== 'HS256') return { ok: false, reason: 'unsupported-alg' };

  if (!signatureB64 || !/^[A-Za-z0-9_-]+$/.test(signatureB64)) return { ok: false, reason: 'malformed' };
  const actualSig = Buffer.from(signatureB64, 'base64url');
  const expectedSig = createHmac('sha256', key).update(`${headerB64}.${payloadB64}`).digest();
  if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
    return { ok: false, reason: 'invalid-signature' };
  }

  const payload = decodeBase64UrlJson(payloadB64);
  if (!payload) return { ok: false, reason: 'malformed' };

  const exp = payload.exp;
  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);
  if (typeof exp !== 'number' || !Number.isFinite(exp)) return { ok: false, reason: 'invalid-claims' };
  if (nowSec >= exp) return { ok: false, reason: 'expired' };

  const channelId = typeof payload.channel_id === 'string' ? payload.channel_id.trim() : '';
  const opaqueUserId = typeof payload.opaque_user_id === 'string' ? payload.opaque_user_id.trim() : '';
  const role = typeof payload.role === 'string' ? payload.role : '';
  const rawUserId = payload.user_id;
  const userId = typeof rawUserId === 'string' && rawUserId.trim().length > 0 ? rawUserId.trim() : null;

  if (!channelId || !opaqueUserId || !ALLOWED_ROLES.has(role)) {
    return { ok: false, reason: 'invalid-claims' };
  }
  if (options.expectedChannelId && channelId !== options.expectedChannelId) {
    return { ok: false, reason: 'wrong-channel' };
  }

  return {
    ok: true,
    claims: {
      opaqueUserId,
      userId,
      channelId,
      role: role as TwitchExtRole,
      isBroadcaster: role === 'broadcaster',
      exp,
    },
  };
};

export const extError = (
  statusCode: number,
  code: ExtErrorCode,
  message: string,
  details?: ExtErrorDetails,
) => {
  const payload: ExtErrorResponse = details ? { code, message, details } : { code, message };
  return createError({ statusCode, statusMessage: code, data: payload });
};

const extractBearer = (event: H3Event): string | null => {
  const header = getHeader(event, 'authorization');
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || null;
};

// Проверка JWT зрителя из расширения (работает и до Share ID — тогда userId === null)
export const requireTwitchExtAuth = (event: H3Event): TwitchExtClaims => {
  const secret = process.env.TWITCH_EXT_SECRET?.trim() ?? '';
  if (!secret) {
    throw extError(503, 'UNCONFIGURED', 'Twitch Extension is not configured on the server.');
  }
  const token = extractBearer(event);
  if (!token) {
    throw extError(401, 'UNAUTHORIZED', 'Missing Authorization Bearer token.');
  }
  const expectedChannelId = process.env.TWITCH_USER_ID?.trim() || undefined;
  const result = verifyTwitchExtJwt(token, { secret, expectedChannelId });
  if (!result.ok) {
    if (result.reason === 'invalid-secret') {
      throw extError(503, 'UNCONFIGURED', 'Invalid TWITCH_EXT_SECRET on the server.');
    }
    throw extError(401, 'UNAUTHORIZED', 'Invalid or expired Twitch Extension token.');
  }
  return result.claims;
};

// Проверка JWT + обязательное наличие `user_id` (зритель нажал «Поделиться ID»)
export const requireTwitchExtUser = (event: H3Event): TwitchExtUserClaims => {
  const claims = requireTwitchExtAuth(event);
  if (!claims.userId) {
    throw extError(403, 'ID_SHARE_REQUIRED', 'Please share your Twitch ID to perform this action.');
  }
  return { ...claims, userId: claims.userId };
};

// Лимит мутаций расширения по twitchId (30 действий в минуту на зрителя)
const extMutationLimiter = createRateLimiter(30, 60_000);

export const requireTwitchExtMutation = (event: H3Event): TwitchExtUserClaims => {
  const user = requireTwitchExtUser(event);
  const hit = extMutationLimiter.hit(user.userId);
  if (!hit.ok) {
    setHeader(event, 'retry-after', hit.retryAfterSec);
    throw extError(429, 'RATE_LIMITED', 'Too many actions. Please wait a moment.');
  }
  return user;
};

// Вызов внутреннего API бота для действий с героями из расширения
export const forwardExtHeroAction = async <T extends { ok: true }>(
  request: ExtBotActionRequest,
): Promise<T> => {
  let result: ExtBotActionResult<T>;
  try {
    result = await callBot<ExtBotActionResult<T>>('/ext/hero', request);
  } catch (error) {
    const statusCode = (error as { statusCode?: number })?.statusCode ?? 502;
    if (statusCode === 502 || statusCode === 503) {
      throw extError(503, 'BOT_UNAVAILABLE', 'Bot is temporarily unavailable. Please try again later.');
    }
    throw extError(500, 'INTERNAL_ERROR', 'Failed to process action.');
  }

  if ('ok' in result && result.ok === false) {
    throw extError(result.status, result.error.code, result.error.message, result.error.details);
  }
  return result as T;
};
