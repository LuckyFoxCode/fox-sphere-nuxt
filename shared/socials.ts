// Ссылки на соцсети для подвала сайта. Правятся в админке («Соцсети»), хранятся JSON-строкой в SystemState.socials.
// Чистая логика: разбор из базы и проверка того, что пришло из формы. Принимаем только https-адреса без логина в ссылке.

export const SOCIAL_KINDS = {
  twitch: { label: 'Twitch', icon: 'i-lucide-twitch' },
  github: { label: 'GitHub', icon: 'i-lucide-github' },
  telegram: { label: 'Telegram', icon: 'i-lucide-send' },
  youtube: { label: 'YouTube', icon: 'i-lucide-youtube' },
  discord: { label: 'Discord', icon: 'i-lucide-message-circle' },
  instagram: { label: 'Instagram', icon: 'i-lucide-instagram' },
  tiktok: { label: 'TikTok', icon: 'i-lucide-music' },
  x: { label: 'X', icon: 'i-lucide-twitter' },
  site: { label: 'Сайт или блог', icon: 'i-lucide-globe' },
} as const;

export type SocialKind = keyof typeof SOCIAL_KINDS;
export type SocialLink = { kind: SocialKind; url: string; label: string };

export const MAX_SOCIALS = 12;
const MAX_URL = 200;
const MAX_LABEL = 40;

// Пока владелец ничего не сохранил, в подвале те же две ссылки, что были зашиты в код
export const DEFAULT_SOCIALS: readonly SocialLink[] = [
  { kind: 'twitch', url: 'https://www.twitch.tv/luckyfoxcode', label: 'Twitch' },
  { kind: 'github', url: 'https://github.com/LuckyFoxCode', label: 'GitHub' },
];

export const isSocialKind = (value: unknown): value is SocialKind =>
  typeof value === 'string' && Object.hasOwn(SOCIAL_KINDS, value);

const safeUrl = (value: unknown): string | null => {
  if (typeof value !== 'string' || value.length > MAX_URL) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
};

export type SocialsCheck = { ok: true; links: SocialLink[] } | { ok: false; error: string };

// Проверка списка из формы: тип из списка, https-адрес, подпись не длиннее 40 знаков, не больше 12 ссылок
export const checkSocials = (input: unknown): SocialsCheck => {
  if (!Array.isArray(input)) return { ok: false, error: 'Ожидался список ссылок.' };
  if (input.length > MAX_SOCIALS) return { ok: false, error: `Ссылок не больше ${MAX_SOCIALS}.` };
  const links: SocialLink[] = [];
  for (const [index, item] of input.entries()) {
    const row = (item ?? {}) as Record<string, unknown>;
    const n = index + 1;
    if (!isSocialKind(row.kind)) return { ok: false, error: `Ссылка ${n}: выберите сеть из списка.` };
    const url = safeUrl(row.url);
    if (!url) return { ok: false, error: `Ссылка ${n}: нужен адрес вида https://…` };
    const label = typeof row.label === 'string' ? row.label.trim().slice(0, MAX_LABEL) : '';
    links.push({ kind: row.kind, url, label: label || SOCIAL_KINDS[row.kind].label });
  }
  return { ok: true, links };
};

// Из базы: null или битый JSON — значит «не задано» (подставятся ссылки по умолчанию); пустой список остаётся пустым
export const parseSocials = (raw: string | null | undefined): SocialLink[] | null => {
  if (!raw) return null;
  try {
    const result = checkSocials(JSON.parse(raw));
    return result.ok ? result.links : null;
  } catch {
    return null;
  }
};
