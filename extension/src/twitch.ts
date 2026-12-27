// Подписка на Twitch Extension Helper (onAuthorized, onContext, requestIdShare).
// Payload JWT разбирается только для UI-статуса — подпись всегда проверяет сервер.
export interface TwitchJwtStatus {
  userId: string | null;
  opaqueUserId: string | null;
  role: string | null;
  isBroadcaster: boolean;
  isLinked: boolean;
  expiresAt: number | null;
}

export interface TwitchAuthState {
  source: 'twitch' | 'waiting' | 'standalone';
  token: string | null;
  channelId: string | null;
  authUserId: string | null;
  status: TwitchJwtStatus;
}

export interface TwitchViewContext {
  isFullScreen: boolean;
  isTheatreMode: boolean;
  arePlayerControlsVisible: boolean;
  language: string | null;
}

export const EMPTY_STATUS: TwitchJwtStatus = {
  userId: null,
  opaqueUserId: null,
  role: null,
  isBroadcaster: false,
  isLinked: false,
  expiresAt: null,
};

function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return atob(padded + '='.repeat(padLen));
}

export function inspectJwtStatus(token: string | null): TwitchJwtStatus {
  if (!token) return EMPTY_STATUS;
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return EMPTY_STATUS;
    const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
    const userId = typeof payload.user_id === 'string' && payload.user_id.length > 0 ? payload.user_id : null;
    const opaqueUserId =
      typeof payload.opaque_user_id === 'string' && payload.opaque_user_id.length > 0
        ? payload.opaque_user_id
        : null;
    const role = typeof payload.role === 'string' ? payload.role : null;
    const expiresAt = typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    return {
      userId,
      opaqueUserId,
      role,
      isBroadcaster: role === 'broadcaster',
      isLinked: userId !== null,
      expiresAt,
    };
  } catch {
    return EMPTY_STATUS;
  }
}

export function hasTwitchHelper(): boolean {
  return Boolean(window.Twitch?.ext);
}

export function subscribeTwitchAuth(
  onAuth: (state: TwitchAuthState) => void,
  onContext?: (ctx: TwitchViewContext) => void,
): void {
  const ext = window.Twitch?.ext;
  if (!ext) {
    onAuth({
      source: 'standalone',
      token: null,
      channelId: null,
      authUserId: null,
      status: EMPTY_STATUS,
    });
    return;
  }

  onAuth({
    source: 'waiting',
    token: null,
    channelId: null,
    authUserId: null,
    status: EMPTY_STATUS,
  });

  ext.onAuthorized((auth) => {
    onAuth({
      source: 'twitch',
      token: auth.token,
      channelId: auth.channelId,
      authUserId: auth.userId,
      status: inspectJwtStatus(auth.token),
    });
  });

  if (onContext && typeof ext.onContext === 'function') {
    ext.onContext((ctx) => {
      onContext({
        isFullScreen: Boolean(ctx.isFullScreen),
        isTheatreMode: Boolean(ctx.isTheatreMode),
        arePlayerControlsVisible: ctx.arePlayerControlsVisible !== false,
        language: ctx.language ?? null,
      });
    });
  }
}

export function requestTwitchIdShare(): boolean {
  const ext = window.Twitch?.ext;
  if (!ext) return false;
  ext.actions.requestIdShare();
  return true;
}
