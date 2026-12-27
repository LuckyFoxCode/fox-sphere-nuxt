import type {
  ExtCatalogResponse,
  ExtErrorResponse,
  ExtMeResponse,
  ExtUseHeroResponse,
} from '../../shared/extension';

export interface ApiLogEntry {
  id: number;
  method: 'GET' | 'POST';
  path: string;
  status: number | 'ERR';
  durationMs: number;
  note: string;
}

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number | 'ERR'; error: ExtErrorResponse };

export function getApiBase(): string {
  const raw = (import.meta.env.VITE_EXT_API_BASE ?? '').trim();
  return raw.replace(/\/+$/, '');
}

let nextLogId = 1;

async function callExtApi<T>(
  method: 'GET' | 'POST',
  path: string,
  token: string | null,
  body: unknown,
  onLog: (entry: ApiLogEntry) => void,
): Promise<ApiResult<T>> {
  const base = getApiBase();
  if (!base) {
    return {
      ok: false,
      status: 'ERR',
      error: { code: 'UNCONFIGURED', message: 'VITE_EXT_API_BASE is not set.' },
    };
  }

  const startedAt = performance.now();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const durationMs = Math.round(performance.now() - startedAt);
    const json = (await res.json().catch(() => null)) as T | ExtErrorResponse | null;

    if (!res.ok) {
      const err: ExtErrorResponse =
        json && typeof json === 'object' && 'code' in json && 'message' in json
          ? (json as ExtErrorResponse)
          : { code: 'INTERNAL_ERROR', message: `HTTP ${res.status}` };
      onLog({ id: nextLogId++, method, path, status: res.status, durationMs, note: err.code });
      return { ok: false, status: res.status, error: err };
    }

    onLog({ id: nextLogId++, method, path, status: res.status, durationMs, note: 'OK' });
    return { ok: true, status: res.status, data: json as T };
  } catch (error) {
    const durationMs = Math.round(performance.now() - startedAt);
    const message = error instanceof Error ? error.message : 'Network error';
    onLog({ id: nextLogId++, method, path, status: 'ERR', durationMs, note: message });
    return {
      ok: false,
      status: 'ERR',
      error: { code: 'INTERNAL_ERROR', message },
    };
  }
}

export const fetchCatalog = (token: string | null, onLog: (e: ApiLogEntry) => void) =>
  callExtApi<ExtCatalogResponse>('GET', '/api/ext/catalog', token, undefined, onLog);

export const fetchMe = (token: string | null, onLog: (e: ApiLogEntry) => void) =>
  callExtApi<ExtMeResponse>('GET', '/api/ext/me', token, undefined, onLog);

export const postUseHero = (token: string | null, heroId: string, onLog: (e: ApiLogEntry) => void) =>
  callExtApi<ExtUseHeroResponse>('POST', '/api/ext/use-hero', token, { heroId }, onLog);
