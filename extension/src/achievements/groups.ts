// Группировка, оправы и акценты редкости ачивок для Twitch Extension.
// Совпадают с `app/utils/achievements.ts` и `app/utils/roulette/rarity.ts`.

export type AchievementGroupId = 'roulette' | 'tower' | 'duels' | 'raidBoss';

export interface AchievementGroupDefinition {
  id: AchievementGroupId;
  icon: 'spin' | 'trophy' | 'swords' | 'boss';
  ids: readonly string[];
}

export const ACHIEVEMENT_GROUPS: readonly AchievementGroupDefinition[] = [
  { id: 'roulette', icon: 'spin', ids: ['jackpot', 'prize1000', 'prize500', 'spins', 'watch-streak', 'golden-beer'] },
  { id: 'tower', icon: 'trophy', ids: ['tower-floor', 'tower-boss', 'hero-level', 'tower-squad', 'tower-helps'] },
  { id: 'duels', icon: 'swords', ids: ['duel-wins', 'duels-played', 'duel-stronger', 'bot-wins', 'bot-streak'] },
  {
    id: 'raidBoss',
    icon: 'boss',
    ids: ['boss-fights', 'boss-wins', 'boss-first', 'boss-last-hit', 'boss-mvp', 'boss-summoner', 'boss-crit', 'boss-squad'],
  },
];

const RARITY_ACCENTS = ['#8fc9b8', '#6aa8ff', '#c47bff', '#ffb52e', '#ff5f98'] as const;
const RARITY_LABELS = ['common', 'rare', 'epic', 'legendary', 'mythic'] as const;

export const achievementAccent = (rarity: number): string =>
  RARITY_ACCENTS[Math.min(Math.max(Math.trunc(rarity), 1), 5) - 1]!;

export const achievementRarityLabel = (rarity: number): string =>
  RARITY_LABELS[Math.min(Math.max(Math.trunc(rarity), 1), 5) - 1]!;

export type AchievementFrame =
  | 'arch'
  | 'hex'
  | 'shield'
  | 'pennant'
  | 'diamond'
  | 'octagon'
  | 'kite'
  | 'plaque'
  | 'crest'
  | 'rosette'
  | 'spiked'
  | 'lance'
  | 'banner'
  | 'pentagon'
  | 'burst'
  | 'heater'
  | 'star6'
  | 'clover'
  | 'ticket'
  | 'cog'
  | 'slant';

export const ACHIEVEMENT_FRAMES: Readonly<Record<string, AchievementFrame>> = {
  'tower-floor': 'arch',
  'tower-boss': 'hex',
  'hero-level': 'shield',
  'tower-squad': 'pennant',
  'tower-helps': 'heater',
  'duel-wins': 'diamond',
  'bot-wins': 'octagon',
  'duel-stronger': 'kite',
  'duels-played': 'plaque',
  'boss-fights': 'crest',
  'boss-wins': 'rosette',
  'boss-first': 'spiked',
  'boss-last-hit': 'lance',
  'boss-mvp': 'banner',
  'boss-summoner': 'pentagon',
  'boss-crit': 'burst',
  'boss-squad': 'heater',
  jackpot: 'star6',
  prize1000: 'clover',
  prize500: 'ticket',
  spins: 'cog',
  'bot-streak': 'slant',
};
