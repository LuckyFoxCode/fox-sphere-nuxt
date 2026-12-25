// Настройки из базы и состояние входов Twitch для админки. Сами токены наружу не отдаются.
import { toAdminPaletteId, type AdminPaletteId } from '../../shared/adminPalette';
import { parseHeroReleasesJson, type HeroReleaseOverrides } from '../../shared/heroes';
import { toLang, type Lang } from '../../shared/i18n';
import { DEFAULT_SOCIALS, parseSocials, type SocialLink } from '../../shared/socials';
import type { AdminAccount } from '../../shared/settings';
import { isSameAccount } from '../../shared/twitch';
import { parseSeasonsJson, type SeasonStates, type SeasonUpdate } from '../../shared/seasons';
import { parseWorldSettingsJson, type WorldSettings, type WorldUpdate } from '../../shared/world';
import { parseReactionSettingsJson, type ReactionSettings } from '../../shared/reactions';
import {
  parseWidgetsJson,
  toFollowGoalMode,
  toHeaderMode,
  toMusicMode,
  type FollowGoalMode,
  type HeaderMode,
  type MusicMode,
  type WidgetId,
  type WidgetStates,
} from '../../shared/widgets';

const STATE_ID = 1;

export const getBotLang = async (): Promise<Lang> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { botLang: true } });
  return toLang(row?.botLang);
};

export const setBotLang = async (botLang: Lang): Promise<void> => {
  await prisma.systemState.upsert({ where: { id: STATE_ID }, create: { id: STATE_ID, botLang }, update: { botLang } });
};

// Какой аккаунт под какую роль — решается так же, как при входе и в боте (bot/src/twitch/auth.ts)
export const getTwitchAccounts = async (): Promise<AdminAccount[]> => {
  const botId = process.env.TWITCH_BOT_ID ?? '';
  const userId = process.env.TWITCH_USER_ID ?? '';
  const saved = await prisma.twitchToken.findMany({ select: { twitchUserId: true, updatedAt: true } });

  const account = (role: AdminAccount['role'], id: string): AdminAccount => {
    // Без обоих id бот берёт единственный токен из таблицы
    const row = id ? saved.find((item) => item.twitchUserId === id) : saved[0];
    return { role, authorized: row !== undefined, updatedAt: row?.updatedAt.toISOString() ?? null };
  };

  if (isSameAccount(botId, userId)) return [account('both', userId)];
  return [account('bot', botId || userId), account('broadcaster', userId)];
};

export const getWidgets = async (): Promise<WidgetStates> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { widgets: true } });
  return parseWidgetsJson(row?.widgets);
};

// Читаем и пишем в одной транзакции, чтобы два быстрых щелчка не затёрли друг друга
export const setWidget = async (id: WidgetId, enabled: boolean): Promise<WidgetStates> =>
  prisma.$transaction(async (tx) => {
    const row = await tx.systemState.findUnique({ where: { id: STATE_ID }, select: { widgets: true } });
    const next = { ...parseWidgetsJson(row?.widgets), [id]: enabled };
    const widgets = JSON.stringify(next);
    await tx.systemState.upsert({ where: { id: STATE_ID }, create: { id: STATE_ID, widgets }, update: { widgets } });
    return next;
  });

export const getHeroReleases = async (): Promise<HeroReleaseOverrides> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { releasedHeroes: true } });
  return parseHeroReleasesJson(row?.releasedHeroes);
};

export const setHeroRelease = async (id: string, released: boolean): Promise<HeroReleaseOverrides> =>
  prisma.$transaction(async (tx) => {
    const row = await tx.systemState.findUnique({ where: { id: STATE_ID }, select: { releasedHeroes: true } });
    const next = { ...parseHeroReleasesJson(row?.releasedHeroes), [id]: released };
    const releasedHeroes = JSON.stringify(next);
    await tx.systemState.upsert({
      where: { id: STATE_ID },
      create: { id: STATE_ID, releasedHeroes },
      update: { releasedHeroes },
    });
    return next;
  });

export const getHeaderMode = async (): Promise<HeaderMode> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { headerMode: true } });
  return toHeaderMode(row?.headerMode);
};

export const setHeaderMode = async (headerMode: HeaderMode): Promise<void> => {
  await prisma.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, headerMode },
    update: { headerMode },
  });
};

export const getMusicMode = async (): Promise<MusicMode> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { musicMode: true } });
  return toMusicMode(row?.musicMode);
};

export const setMusicMode = async (musicMode: MusicMode): Promise<void> => {
  await prisma.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, musicMode },
    update: { musicMode },
  });
};

export const getFollowGoalMode = async (): Promise<FollowGoalMode> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { followGoalMode: true } });
  return toFollowGoalMode(row?.followGoalMode);
};

export const setFollowGoalMode = async (followGoalMode: FollowGoalMode): Promise<void> => {
  await prisma.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, followGoalMode },
    update: { followGoalMode },
  });
};

export const getSeasons = async (): Promise<SeasonStates> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { seasons: true } });
  return parseSeasonsJson(row?.seasons);
};

// Как и у виджетов: чтение и запись в одной транзакции
export const setSeason = async ({ id, mode, intensity }: SeasonUpdate): Promise<SeasonStates> =>
  prisma.$transaction(async (tx) => {
    const row = await tx.systemState.findUnique({ where: { id: STATE_ID }, select: { seasons: true } });
    const current = parseSeasonsJson(row?.seasons);
    const next = { ...current, [id]: { ...current[id], ...(mode && { mode }), ...(intensity && { intensity }) } };
    const seasons = JSON.stringify(next);
    await tx.systemState.upsert({ where: { id: STATE_ID }, create: { id: STATE_ID, seasons }, update: { seasons } });
    return next;
  });

export const getWorldSettings = async (): Promise<WorldSettings> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { world: true } });
  return parseWorldSettingsJson(row?.world);
};

export const setWorldSettings = async (patch: WorldUpdate): Promise<WorldSettings> =>
  prisma.$transaction(async (tx) => {
    const row = await tx.systemState.findUnique({ where: { id: STATE_ID }, select: { world: true } });
    const current = parseWorldSettingsJson(row?.world);
    const next: WorldSettings = { ...current, ...patch };
    const world = JSON.stringify(next);
    await tx.systemState.upsert({ where: { id: STATE_ID }, create: { id: STATE_ID, world }, update: { world } });
    return next;
  });

export const getAdminPalette = async (): Promise<AdminPaletteId | null> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { adminPalette: true } });
  return toAdminPaletteId(row?.adminPalette);
};

export const setAdminPalette = async (adminPalette: AdminPaletteId): Promise<void> => {
  await prisma.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, adminPalette },
    update: { adminPalette },
  });
};

// Ссылки подвала сайта. null в базе — значения по умолчанию; сохранённый пустой список остаётся пустым
export const getSocials = async (): Promise<SocialLink[]> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { socials: true } });
  return parseSocials(row?.socials) ?? [...DEFAULT_SOCIALS];
};

export const setSocials = async (links: SocialLink[]): Promise<void> => {
  const socials = JSON.stringify(links);
  await prisma.systemState.upsert({ where: { id: STATE_ID }, create: { id: STATE_ID, socials }, update: { socials } });
};

export const getReactionSettings = async (): Promise<ReactionSettings> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID }, select: { reactions: true } });
  return parseReactionSettingsJson(row?.reactions);
};

export const setReactionSettings = async (settings: ReactionSettings): Promise<ReactionSettings> => {
  const reactions = JSON.stringify(settings);
  await prisma.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, reactions },
    update: { reactions },
  });
  return settings;
};
