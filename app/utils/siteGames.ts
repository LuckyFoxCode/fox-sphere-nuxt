// Игры для сайта: те же карточки и числа, что в админке (всё берётся из shared/), но без ссылок в админку.
// Русский текст собирает админский adminGames, английский и украинский — по шаблонам из shared/siteText/games.ts
// с теми же числами.
import { ACHIEVEMENT_CATEGORIES, PROFILE_BADGE_SLOTS } from '#shared/achievements';
import { COMMAND_CATEGORIES, type CommandCategoryId } from '#shared/commands';
import { commandText } from '#shared/siteText/commands';
import { BOOST_CONFIG, COIN_EXCHANGE_PACKAGES, COOLDOWNS, WATCH_STREAK_REWARD, XP_REWARDS } from '#shared/economy';
import {
  FISH_BITE_DELAY_MAX_MS,
  FISH_BITE_DELAY_MIN_MS,
  FISH_CATCH_IDS,
  FISH_CATCH_WEIGHTS,
  FISH_CATCHES,
  FISH_COOLDOWN_MS,
  FISH_TOTAL_WEIGHT,
} from '#shared/fishing';
import { DUEL_CONFIG, DUEL_TITLES, duelPot } from '#shared/duel';
import { LOTTERY_CONFIG, LOTTERY_LIST_MIN } from '#shared/lottery';
import { PIVO_COOLDOWN_MS, PIVO_OUTCOME_WEIGHTS, PIVO_TIER_LABELS, PIVO_TIER_THRESHOLDS } from '#shared/pivo';
import {
  RAID_BOSS_CONFIG,
  RAID_BOSS_MODIFIERS,
  RAID_BOSS_SMALL_SQUAD_BUFF,
} from '#shared/raidBoss';
import {
  JACKPOT_SEED,
  JACKPOT_SHARE,
  ROULETTE_PRICE,
  ROULETTE_PRIZE_WEIGHTS,
  ROULETTE_PRIZES,
  ROULETTE_SEGMENT_IDS,
  ROULETTE_TOTAL_WEIGHT,
  SPIN_COOLDOWN_MS,
} from '#shared/roulette';
import { fill, INTL_LOCALES, type SiteLocale } from '#shared/siteLocale';
import { GAME_TEXT, type GameId } from '#shared/siteText/games';
import { FRUIT_PRICE_PER_LEVEL, fruitPrice, heroXpToNext } from '#shared/tower';
import { siteLinkFor } from '#shared/viewerSite';
import { adminGames, type AdminGame, type AdminGameLink } from '~/utils/adminGames';

const seconds = (ms: number): number => ms / 1000;

// Параметры шаблонов правил: имена общие для всех языков, лишние шаблон просто не использует
const params = (prefix: string, locale: SiteLocale): Record<GameId, Record<string, string | number>> => {
  const percent = (weight: number, total: number): string =>
    `${((weight / total) * 100).toLocaleString(INTL_LOCALES[locale], { maximumFractionDigits: 1 })}%`;
  const gold = PIVO_OUTCOME_WEIGHTS.golden;
  return {
    heroes: { prefix, price: FRUIT_PRICE_PER_LEVEL, first: fruitPrice(1), second: fruitPrice(2), xp: heroXpToNext(1) },
    duel: {
      prefix,
      ttl: seconds(DUEL_CONFIG.CHALLENGE_TTL_MS),
      stake: DUEL_CONFIG.STAKE,
      pot: duelPot(),
      botFights: DUEL_CONFIG.BOT_FIGHTS_PER_DAY,
      botLevels: DUEL_CONFIG.BOT_LEVELS_PER_WIN,
      same: DUEL_CONFIG.SAME_OPPONENT_DAILY,
      titles: Object.keys(DUEL_TITLES).length,
    },
    raidBoss: {
      prefix,
      points: RAID_BOSS_CONFIG.POINTS_COST,
      joinSec: seconds(RAID_BOSS_CONFIG.JOIN_WINDOW_MS),
      minFighters: RAID_BOSS_CONFIG.MIN_PARTICIPANTS,
      fightSec: seconds(RAID_BOSS_CONFIG.FIGHT_MS),
      smallMax: RAID_BOSS_CONFIG.SMALL_SQUAD,
      smallBuff: RAID_BOSS_SMALL_SQUAD_BUFF.title[locale],
      smallEffect: RAID_BOSS_SMALL_SQUAD_BUFF.shortEffect[locale],
      potBase: RAID_BOSS_CONFIG.POT_BASE,
      potPer: RAID_BOSS_CONFIG.POT_PER_PLAYER,
      potCap: RAID_BOSS_CONFIG.POT_CAP,
      equalPct: Math.round(RAID_BOSS_CONFIG.EQUAL_SHARE * 100),
      defeatPct: Math.round(RAID_BOSS_CONFIG.DEFEAT_SHARE * 100),
      xpWin: RAID_BOSS_CONFIG.VIEWER_XP_WIN,
      xpLoss: RAID_BOSS_CONFIG.VIEWER_XP_LOSS,
      lastHitXp: RAID_BOSS_CONFIG.LAST_HIT_XP,
      heroXpWin: RAID_BOSS_CONFIG.HERO_XP_WIN,
      heroXpLoss: RAID_BOSS_CONFIG.HERO_XP_LOSS,
    },
    roulette: { price: ROULETTE_PRICE, cooldown: seconds(SPIN_COOLDOWN_MS), share: JACKPOT_SHARE, seed: JACKPOT_SEED },
    fish: { cooldown: seconds(FISH_COOLDOWN_MS), min: seconds(FISH_BITE_DELAY_MIN_MS), max: seconds(FISH_BITE_DELAY_MAX_MS) },
    lottery: {
      prefix,
      perMessage: LOTTERY_CONFIG.XP_PER_MESSAGE,
      cooldown: seconds(LOTTERY_CONFIG.XP_COOLDOWN_MS),
      threshold: LOTTERY_CONFIG.TICKET_XP_THRESHOLD,
      winners: LOTTERY_CONFIG.WINNERS_COUNT,
      listMin: LOTTERY_LIST_MIN,
    },
    boost: {
      prefix,
      multiplier: BOOST_CONFIG.MULTIPLIER,
      min: BOOST_CONFIG.MIN_MINUTES,
      max: BOOST_CONFIG.MAX_MINUTES,
      default: BOOST_CONFIG.DEFAULT_MINUTES,
      auto: BOOST_CONFIG.AUTO_MINUTES,
    },
    pivo: { cooldown: seconds(PIVO_COOLDOWN_MS), chance: percent(gold, PIVO_OUTCOME_WEIGHTS.regular + gold) },
    economy: {
      cooldown: seconds(COOLDOWNS.XP_MESSAGE_COOLDOWN),
      viewer: XP_REWARDS.DEFAULT,
      follower: XP_REWARDS.FOLLOWER,
      subscriber: XP_REWARDS.SUBSCRIBER,
      broadcaster: XP_REWARDS.BROADCASTER,
      vip: XP_REWARDS.VIP_BONUS,
      founder: XP_REWARDS.FOUNDER_BONUS,
      xpPer: WATCH_STREAK_REWARD.XP_PER_STREAK,
      coinsPer: WATCH_STREAK_REWARD.COINS_PER_STREAK,
    },
    achievements: { slots: PROFILE_BADGE_SLOTS },
  };
};

const translated = (locale: 'en' | 'uk', prefix: string): AdminGame[] => {
  const text = GAME_TEXT[locale];
  const intl = INTL_LOCALES[locale];
  const values = params(prefix, locale);
  const percent = (weight: number, total: number): string =>
    `${((weight / total) * 100).toLocaleString(intl, { maximumFractionDigits: 1 })}%`;
  // Поиск на странице команд идёт по названию группы на языке сайта
  const commandsLink = (id: CommandCategoryId): AdminGameLink => {
    const category = COMMAND_CATEGORIES.find((item) => item.id === id)!;
    const title = commandText(locale).category(id, category).title;
    return { label: text.commandsLabel, to: `/commands?q=${encodeURIComponent(title)}`, icon: 'i-lucide-terminal' };
  };
  const base = adminGames(prefix);
  const tables: Partial<Record<GameId, { title: string; head: [string, string]; rows: [string, string][] }>> = {};
  const rows: Partial<Record<GameId, [string, string][]>> = {
    raidBoss: [
      [RAID_BOSS_SMALL_SQUAD_BUFF.title[locale], RAID_BOSS_SMALL_SQUAD_BUFF.description[locale]],
      ...RAID_BOSS_MODIFIERS.filter((mod) => mod.id !== 'none').map<[string, string]>((mod) => [
        mod.title[locale],
        mod.description[locale],
      ]),
    ],
    roulette: ROULETTE_SEGMENT_IDS.map((id) => {
      const prize = ROULETTE_PRIZES[id];
      const name =
        prize.prizeType === 'coins'
          ? fill(text.prizes.coins, { n: prize.coinAmount })
          : prize.prizeType === 'xp'
            ? fill(text.prizes.xp, { n: prize.xpAmount })
            : prize.prizeType === 'jackpot'
              ? text.prizes.jackpot
              : text.prizes.empty;
      return [name, percent(ROULETTE_PRIZE_WEIGHTS[id], ROULETTE_TOTAL_WEIGHT)];
    }),
    fish: FISH_CATCH_IDS.map((id) => {
      const caught = FISH_CATCHES[id];
      const name =
        caught.catchType === 'coins'
          ? fill(text.catches.coins, { n: caught.coinAmount })
          : caught.catchType === 'xp'
            ? fill(text.catches.xp, { n: caught.xpAmount })
            : caught.catchType === 'bank'
              ? fill(text.catches.bank, { n: caught.bankAmount })
              : text.catches.empty;
      return [name, percent(FISH_CATCH_WEIGHTS[id], FISH_TOTAL_WEIGHT)];
    }),
    pivo: PIVO_TIER_THRESHOLDS.map((threshold, index) => [PIVO_TIER_LABELS[index]!, String(threshold)]),
    economy: Object.values(COIN_EXCHANGE_PACKAGES).map((pack) => [pack.title, `${pack.points} → ${pack.coins}`]),
    achievements: ACHIEVEMENT_CATEGORIES.map((category) => [
      category.title,
      category.requirements
        ? category.requirements.map((tier) => fill(text.squadTier, { heroes: tier.heroes, floor: tier.floor })).join('; ')
        : fill(text.thresholds, { list: category.thresholds.join(', '), unit: category.unit }),
    ]),
  };
  for (const id of Object.keys(rows) as GameId[]) {
    const game = text.games[id];
    if (game.tableTitle && game.tableHead) tables[id] = { title: game.tableTitle, head: game.tableHead, rows: rows[id]! };
  }

  return base.map((game) => {
    const copy = text.games[game.id];
    return {
      ...game,
      title: copy.title,
      summary: fill(copy.summary, values[game.id]),
      rules: copy.rules.map((rule) => fill(rule, values[game.id])),
      table: tables[game.id],
      links: game.links.map((link) => (link.to.startsWith('/admin/commands') ? commandsLink(categoryOf(link.to)) : link)),
    };
  });
};

// Категория команд из ссылки админки: в ней закодировано русское название группы
const categoryOf = (to: string): CommandCategoryId => {
  const title = decodeURIComponent(to.split('q=')[1] ?? '');
  return COMMAND_CATEGORIES.find((item) => item.title === title)?.id ?? 'about';
};

export const siteGames = (prefix: string, locale: SiteLocale = 'ru'): AdminGame[] => {
  const games = locale === 'ru' ? adminGames(prefix) : translated(locale, prefix);
  return games.map((game) => ({
    ...game,
    links: game.links.flatMap((link) => {
      const to = siteLinkFor(link.to);
      return to ? [{ ...link, to }] : [];
    }),
  }));
};

// Описания команд для подсказок на карточке (на сайте тот же язык)
export const gameCommandHint = (locale: SiteLocale, name: string, fallback: string): string =>
  commandText(locale).description(name, true, fallback);
