import type {
  ExtAscendHeroResponse,
  ExtBuyFruitResponse,
  ExtBuyHeroResponse,
  ExtCatalogResponse,
  ExtErrorResponse,
  ExtMeResponse,
  ExtUseHeroResponse,
  ExtUseSkinResponse,
} from '../../shared/extension';

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number | 'ERR'; error: ExtErrorResponse };

let devProxyMode = false;

export function setDevProxyMode(enabled: boolean): void {
  devProxyMode = import.meta.env.DEV && enabled;
}

export function getApiBase(): string {
  const raw = (import.meta.env.VITE_EXT_API_BASE ?? '').trim();
  return raw.replace(/\/+$/, '');
}

async function callExtApi<T>(
  method: 'GET' | 'POST',
  path: string,
  token: string | null,
  body?: unknown,
): Promise<ApiResult<T>> {
  const base = devProxyMode ? '' : getApiBase();
  if (!base && !devProxyMode) {
    return {
      ok: false,
      status: 'ERR',
      error: { code: 'UNCONFIGURED', message: 'API base URL is not configured.' },
    };
  }

  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => null)) as T | ExtErrorResponse | null;

    if (!res.ok) {
      const err: ExtErrorResponse =
        json && typeof json === 'object' && 'code' in json && 'message' in json
          ? (json as ExtErrorResponse)
          : { code: 'INTERNAL_ERROR', message: `HTTP ${res.status}` };
      return { ok: false, status: res.status, error: err };
    }

    return { ok: true, status: res.status, data: json as T };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Network error';
    return {
      ok: false,
      status: 'ERR',
      error: { code: 'INTERNAL_ERROR', message },
    };
  }
}

export const fetchCatalog = (token: string | null) =>
  callExtApi<ExtCatalogResponse>('GET', '/api/ext/catalog', token);

export const fetchMe = (token: string | null) =>
  callExtApi<ExtMeResponse>('GET', '/api/ext/me', token);

export const postBuyHero = (token: string | null, heroId: string) =>
  callExtApi<ExtBuyHeroResponse>('POST', '/api/ext/buy-hero', token, { heroId });

export const postBuyFruit = (token: string | null, heroId?: string) =>
  callExtApi<ExtBuyFruitResponse>('POST', '/api/ext/buy-fruit', token, heroId ? { heroId } : {});

export const postUseHero = (token: string | null, heroId: string) =>
  callExtApi<ExtUseHeroResponse>('POST', '/api/ext/use-hero', token, { heroId });

export const postUseSkin = (token: string | null, skinTier: number | null, heroId?: string) =>
  callExtApi<ExtUseSkinResponse>('POST', '/api/ext/use-skin', token, heroId ? { heroId, skinTier } : { skinTier });

export const postAscendHero = (token: string | null, heroId?: string) =>
  callExtApi<ExtAscendHeroResponse>('POST', '/api/ext/ascend-hero', token, heroId ? { heroId } : {});

export const heroThumbSrc = (skinOrHeroId: string): string => `./heroes/${skinOrHeroId}.webp`;

export const rankIconSrc = (iconTier: number): string =>
  `./ranks/rank-${String(Math.max(1, Math.min(9, Math.trunc(iconTier)))).padStart(2, '0')}.webp`;

export const achievementThumbSrc = (artKey: string): string => `./achievements/${artKey}.webp`;
