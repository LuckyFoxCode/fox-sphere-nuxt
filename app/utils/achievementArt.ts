// Картинка ачивки для ступени: у каждой категории своя функция с эволюцией по ступеням (achievementIcons.ts).
import { TIERED_ART } from '~/utils/achievementIcons';
import type { ArtShape } from '~/utils/roulette/art';

export const artShapes = (category: string, tier: number): ArtShape[] => TIERED_ART[category]?.(tier) ?? [];
