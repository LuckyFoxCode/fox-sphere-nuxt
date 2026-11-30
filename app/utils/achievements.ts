// Оформление ачивок: пять ступеней редкости берут цвета карточек рулетки (app/utils/roulette/rarity.ts),
// чтобы значок и приз одной редкости читались одинаково.
import type { RouletteRarity } from '#shared/roulette';
import { RARITY_STYLES } from '~/utils/roulette/rarity';

export const ACHIEVEMENT_RARITIES: readonly RouletteRarity[] = ['common', 'rare', 'epic', 'legendary', 'jackpot'];

export const achievementAccent = (rarity: number): string =>
  RARITY_STYLES[ACHIEVEMENT_RARITIES[Math.min(Math.max(rarity, 1), 5) - 1]!].accent;

// Пятая ступень у ачивок называется mythic: «jackpot» остаётся именем редкости приза рулетки
export const achievementRarityLabel = (rarity: number): string =>
  rarity >= 5 ? 'mythic' : RARITY_STYLES[ACHIEVEMENT_RARITIES[Math.min(Math.max(rarity, 1), 5) - 1]!].label;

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
