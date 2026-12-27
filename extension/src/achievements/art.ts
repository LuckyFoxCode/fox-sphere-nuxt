// Минимальные геометрия-хелперы, нужные для `icons.ts` (из `app/utils/roulette/art.ts`).
export interface ArtShape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  dash?: string;
  solid?: boolean;
}

const GOLD_LIGHT = '#fff1bd';

export const circle = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

const spark = (cx: number, cy: number, r: number): string => {
  const k = r * 0.28;
  return `M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z`;
};

export const sparkle = (cx: number, cy: number, r: number, fill = GOLD_LIGHT): ArtShape => ({
  d: spark(cx, cy, r),
  fill,
  width: 1.5,
});
