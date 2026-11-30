// Картинки значков из тех же «вырубных наклеек», что и призы рулетки (app/utils/roulette/art.ts):
// сундуки и корона взяты оттуда как есть, колесо для спинов нарисовано теми же приёмами.
import { circle, ROULETTE_ART, sparkle, type ArtShape } from '~/utils/roulette/art';

const INK = '#2b2630';
const GOLD = '#ffd066';
const GOLD_SHADE = '#e79a35';
const PAPER = '#fff1bd';
const GOLD_LIGHT = '#fff1bd';

const polar = (radius: number, angle: number): string =>
  `${(50 + radius * Math.sin(angle)).toFixed(2)} ${(54 - radius * Math.cos(angle)).toFixed(2)}`;

const wheel = (): ArtShape[] => [
  { d: circle(50, 54, 36), fill: GOLD_SHADE, width: 3 },
  ...Array.from({ length: 10 }, (_, index): ArtShape => {
    const from = (index / 10) * Math.PI * 2;
    const to = ((index + 1) / 10) * Math.PI * 2;
    return { d: `M50 54L${polar(29, from)}A29 29 0 0 1 ${polar(29, to)}Z`, fill: index % 2 === 0 ? GOLD : PAPER, width: 1.6, solid: false };
  }),
  { d: circle(50, 54, 29), stroke: INK, width: 2, solid: false },
  { d: circle(50, 54, 7.5), fill: '#ff7fb0', width: 2.2, solid: false },
  { d: circle(48, 52, 2.2), fill: '#fff', stroke: 'none', solid: false },
  // Указатель сверху
  { d: 'M50 24L41 6H59Z', fill: '#ff5f98', width: 2.5 },
  sparkle(90, 18, 10),
  sparkle(10, 84, 7),
];

const STONE = '#b7a9c9';
const BONE = '#f7eedd';

// Башня: каменный ярус с зубцами, флаг, дверь и бойницы
const tower = (): ArtShape[] => [
  { d: 'M24 44V26H34V33H43V26H57V33H66V26H76V44Z', fill: STONE, width: 3 },
  { d: 'M30 90V44H70V90Z', fill: STONE, width: 3 },
  { d: 'M44 90V74A6 6 0 0 1 56 74V90Z', fill: INK, stroke: INK, width: 2, solid: false },
  { d: 'M47 54H53V64H47Z', fill: INK, stroke: INK, width: 1.5, solid: false },
  { d: 'M30 70H70', stroke: INK, width: 1.6, dash: '4 3', solid: false },
  { d: 'M50 26V6', stroke: INK, width: 2.5 },
  { d: 'M50 7L69 13L50 20Z', fill: '#ff5f98', width: 2.2 },
  sparkle(86, 30, 9),
  sparkle(12, 70, 7),
];

// Череп босса в золотой короне
const bossSkull = (): ArtShape[] => [
  { d: circle(50, 50, 27), fill: BONE, width: 3 },
  { d: 'M36 68H64V82Q64 87 59 87H41Q36 87 36 82Z', fill: BONE, width: 3 },
  { d: 'M44 76V87M50 76V87M56 76V87', stroke: INK, width: 2, solid: false },
  { d: circle(40, 50, 7), fill: INK, stroke: INK, width: 1, solid: false },
  { d: circle(60, 50, 7), fill: INK, stroke: INK, width: 1, solid: false },
  { d: circle(40, 50, 2.4), fill: '#ff5f98', stroke: 'none', solid: false },
  { d: circle(60, 50, 2.4), fill: '#ff5f98', stroke: 'none', solid: false },
  { d: 'M50 58L45 66H55Z', fill: INK, stroke: INK, width: 1, solid: false },
  { d: 'M30 28L35 10L44 21L50 6L56 21L65 10L70 28Z', fill: GOLD, width: 2.6 },
  sparkle(88, 22, 8),
  sparkle(12, 78, 7),
];

// Щит со стрелкой вверх: уровень героя
const levelShield = (): ArtShape[] => [
  { d: 'M50 8L84 21V50C84 73 67 87 50 94C33 87 16 73 16 50V21Z', fill: '#8fc9b8', width: 3 },
  { d: 'M50 19L74 28V50C74 67 62 78 50 84C38 78 26 67 26 50V28Z', fill: GOLD_LIGHT, stroke: INK, width: 2, solid: false },
  { d: 'M50 30L64 48H56V66H44V48H36Z', fill: GOLD, stroke: INK, width: 2.4, solid: false },
  sparkle(88, 14, 8),
  sparkle(10, 86, 7),
];

// Три героя плечом к плечу
const squad = (): ArtShape[] => [
  { d: 'M10 92Q10 72 28 72Q46 72 46 92Z', fill: '#e08aa4', width: 2.6 },
  { d: circle(28, 56, 14), fill: '#dba97a', width: 2.6 },
  { d: 'M54 92Q54 72 72 72Q90 72 90 92Z', fill: '#8fc9b8', width: 2.6 },
  { d: circle(72, 56, 14), fill: '#dba97a', width: 2.6 },
  { d: 'M26 92Q26 64 50 64Q74 64 74 92Z', fill: GOLD_SHADE, width: 2.8 },
  { d: circle(50, 44, 17), fill: '#e9bf94', width: 2.8 },
  { d: 'M13 53A15 15 0 0 1 43 53Q28 45 13 53Z', fill: '#42527a', stroke: INK, width: 2, solid: false },
  { d: 'M57 52Q72 45 87 52V57Q72 50 57 57Z', fill: '#e04f5f', stroke: INK, width: 2, solid: false },
  { d: 'M33 43A17 17 0 0 1 67 43Q50 35 33 43Z', fill: '#9aa3b5', stroke: INK, width: 2, solid: false },
  { d: circle(44, 45, 2), fill: INK, stroke: 'none', solid: false },
  { d: circle(56, 45, 2), fill: INK, stroke: 'none', solid: false },
  sparkle(88, 20, 8),
];

const WOOD = '#a9654a';

const rotate = (x: number, y: number, angle: number, cx: number, cy: number): [number, number] => {
  const rad = (angle * Math.PI) / 180;
  return [cx + x * Math.cos(rad) - y * Math.sin(rad), cy + x * Math.sin(rad) + y * Math.cos(rad)];
};

const polygon = (points: readonly (readonly [number, number])[]): string =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

// Меч клинком вверх из точки (cx, cy), повёрнутый на angle градусов: клинок, гарда, рукоять и навершие
const sword = (cx: number, cy: number, angle: number): ArtShape[] => {
  const place = (points: readonly (readonly [number, number])[]): string =>
    polygon(points.map(([x, y]) => rotate(x, y, angle, cx, cy)));
  const [px, py] = rotate(0, 22, angle, cx, cy);
  return [
    { d: place([[0, -44], [4.5, -36], [4.5, 0], [-4.5, 0], [-4.5, -36]]), fill: BONE, width: 2.4 },
    { d: place([[-13, 0], [13, 0], [13, 5], [-13, 5]]), fill: GOLD, width: 2.4 },
    { d: place([[-2.5, 5], [2.5, 5], [2.5, 18], [-2.5, 18]]), fill: WOOD, width: 2 },
    { d: circle(px, py, 3.6), fill: GOLD, width: 2 },
  ];
};

// Дуэль с игроком: два скрещённых меча и искра над ними
const swords = (): ArtShape[] => [
  ...sword(50, 58, 40),
  ...sword(50, 58, -40),
  sparkle(50, 14, 10),
  sparkle(88, 74, 7),
  sparkle(12, 78, 6),
];

// Бот-слейер: разбитая голова бота: крестики вместо глаз, трещина и сломанная антенна
const brokenBot = (): ArtShape[] => [
  { d: 'M24 28H76Q80 28 80 32V72Q80 76 76 76H24Q20 76 20 72V32Q20 28 24 28Z', fill: STONE, width: 3 },
  { d: 'M20 44H12V62H20M80 44H88V62H80', fill: STONE, width: 2.4 },
  { d: 'M28 40L42 54M42 40L28 54M58 40L72 54M72 40L58 54', stroke: INK, width: 3.6, solid: false },
  { d: 'M32 68L38 63L44 68L50 63L56 68L62 63L68 68', stroke: INK, width: 2.6, solid: false },
  { d: 'M56 28L50 40L60 47L53 60', stroke: '#ff5f98', width: 2.6, solid: false },
  { d: 'M40 28V20L46 14', stroke: INK, width: 2.6 },
  sparkle(54, 10, 7, '#ff9bbd'),
  sparkle(88, 24, 7),
];

// Серия побед: молния на медали
const bolt = (): ArtShape[] => [
  { d: 'M60 4L22 56H46L36 96L80 38H55Z', fill: GOLD, width: 3 },
  { d: 'M57 16L36 46H50', stroke: GOLD_LIGHT, width: 2.8, solid: false },
  { d: 'M16 30H30M10 44H22M70 72H88M76 84H92', stroke: GOLD_SHADE, width: 3, solid: false },
  sparkle(86, 18, 8),
  sparkle(14, 80, 6),
];

// Победа над сильнейшим: рогатый шлем великана, пробитый мечом сверху
const giantHelm = (): ArtShape[] => [
  { d: 'M24 46C10 42 8 24 16 14C18 28 28 32 32 36Z', fill: BONE, width: 2.4 },
  { d: 'M76 46C90 42 92 24 84 14C82 28 72 32 68 36Z', fill: BONE, width: 2.4 },
  { d: 'M24 54A26 26 0 0 1 76 54V82H24Z', fill: STONE, width: 3 },
  { d: 'M32 62H68V70H32Z', fill: INK, stroke: INK, width: 1, solid: false },
  { d: 'M47 54H53V82H47Z', fill: '#9d90b2', width: 2, solid: false },
  { d: 'M50 60L56 52V20H44V52Z', fill: BONE, width: 2.4 },
  { d: 'M36 14H64V20H36Z', fill: GOLD, width: 2.4 },
  { d: 'M47 2H53V14H47Z', fill: WOOD, width: 2 },
  sparkle(86, 62, 8),
  sparkle(14, 74, 6),
];

// Сыграно дуэлей: латная перчатка с золотым манжетом и звездой, брошенный вызов
const gauntlet = (): ArtShape[] => [
  {
    d: 'M30 74V52Q30 46 36 46H42V28Q42 22 48 22Q54 22 54 28V38H56V24Q56 18 62 18Q68 18 68 24V38H70V28Q70 22 76 22Q82 22 82 28V62Q82 74 68 74Z',
    fill: BONE,
    width: 2.8,
  },
  { d: 'M30 58L16 46Q12 42 16 38Q20 34 24 38L36 50', fill: BONE, width: 2.6 },
  { d: 'M54 40V52M68 40V52', stroke: INK, width: 2, solid: false },
  { d: 'M26 74H74V90H26Z', fill: GOLD, width: 2.8 },
  { d: circle(33, 82, 2), fill: INK, stroke: 'none', solid: false },
  { d: circle(67, 82, 2), fill: INK, stroke: 'none', solid: false },
  sparkle(50, 82, 6),
  sparkle(88, 14, 8),
];

export const ACHIEVEMENT_ART: Record<string, ArtShape[]> = {
  'duel-wins': swords(),
  'duels-played': gauntlet(),
  'duel-stronger': giantHelm(),
  'bot-wins': brokenBot(),
  'bot-streak': bolt(),
  spins: wheel(),
  prize500: ROULETTE_ART.coins500,
  prize1000: ROULETTE_ART.coins1000,
  jackpot: ROULETTE_ART.jackpot,
  'tower-floor': tower(),
  'tower-boss': bossSkull(),
  'hero-level': levelShield(),
  'tower-squad': squad(),
};
