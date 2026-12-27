/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_EXT_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface TwitchExtAuth {
  channelId: string;
  clientId: string;
  token: string;
  helixToken?: string;
  userId: string;
}

interface TwitchExtContext {
  theme?: 'light' | 'dark';
  language?: string;
  isFullScreen?: boolean;
  isTheatreMode?: boolean;
  arePlayerControlsVisible?: boolean;
}

interface TwitchExtHelper {
  onAuthorized(callback: (auth: TwitchExtAuth) => void): void;
  onContext(callback: (context: TwitchExtContext, changed: string[]) => void): void;
  actions: {
    requestIdShare(): void;
  };
  viewer?: {
    id?: string | null;
    opaqueId?: string;
    isLinked?: boolean;
    role?: string;
  };
}

interface Window {
  Twitch?: {
    ext?: TwitchExtHelper;
  };
}
