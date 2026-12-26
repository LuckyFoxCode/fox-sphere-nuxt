// Оформление ачивок: пять ступеней редкости берут цвета карточек рулетки (app/utils/roulette/rarity.ts),
// чтобы значок и приз одной редкости читались одинаково.
import { ACHIEVEMENT_CATEGORIES, type AchievementCategory } from '#shared/achievements';
import type { RouletteRarity } from '#shared/roulette';
import { RARITY_STYLES } from '~/utils/roulette/rarity';

export const ACHIEVEMENT_RARITIES: readonly RouletteRarity[] = ['common', 'rare', 'epic', 'legendary', 'jackpot'];

export const achievementAccent = (rarity: number): string =>
  RARITY_STYLES[ACHIEVEMENT_RARITIES[Math.min(Math.max(rarity, 1), 5) - 1]!].accent;

// Пятая ступень у ачивок называется mythic: «jackpot» остаётся именем редкости приза рулетки
export const achievementRarityLabel = (rarity: number): string =>
  rarity >= 5 ? 'mythic' : RARITY_STYLES[ACHIEVEMENT_RARITIES[Math.min(Math.max(rarity, 1), 5) - 1]!].label;

export type AchievementGroupId = 'roulette' | 'tower' | 'duels' | 'raidBoss';

export interface AchievementGroupDefinition {
  id: AchievementGroupId;
  icon: string;
  ids: readonly string[];
}

// Смысловая группировка всех 24 категорий для публичного каталога /achievements
export const ACHIEVEMENT_GROUPS: readonly AchievementGroupDefinition[] = [
  { id: 'roulette', icon: 'i-lucide-dices', ids: ['jackpot', 'prize1000', 'prize500', 'spins', 'watch-streak', 'golden-beer'] },
  { id: 'tower', icon: 'i-lucide-castle', ids: ['tower-floor', 'tower-boss', 'hero-level', 'tower-squad', 'tower-helps'] },
  { id: 'duels', icon: 'i-lucide-swords', ids: ['duel-wins', 'duels-played', 'duel-stronger', 'bot-wins', 'bot-streak'] },
  {
    id: 'raidBoss',
    icon: 'i-lucide-skull',
    ids: ['boss-fights', 'boss-wins', 'boss-first', 'boss-last-hit', 'boss-mvp', 'boss-summoner', 'boss-crit', 'boss-squad'],
  },
];

export const groupedAchievements = (
  categories: readonly AchievementCategory[] = ACHIEVEMENT_CATEGORIES,
): { id: AchievementGroupId; icon: string; items: AchievementCategory[] }[] => {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return ACHIEVEMENT_GROUPS.map((group) => ({
    id: group.id,
    icon: group.icon,
    items: group.ids.flatMap((id) => {
      const category = byId.get(id);
      return category ? [category] : [];
    }),
  }));
};

// Оправа значка: у категорий отсюда своя форма, фон и движение (AchievementGem.vue), остальные рисуются круглой медалью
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
