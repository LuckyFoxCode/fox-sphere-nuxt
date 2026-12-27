// Значки ачивок с эволюцией по ступени: каждая функция получает ступень 1..5 и рисует свою картинку.
// Металл деталей меняется (бронза, серебро, золото, платина, радужный «мифический»), а сама иконка
// обрастает деталями: так пятая ступень это уже другая, богатая картинка, а не тот же значок на другом фоне.
import { circle, sparkle, type ArtShape } from './art';

const BONE = '#f7eedd';
const STONE = '#b7a9c9';
const WOOD = '#a9654a';
const PAPER = '#fff1bd';

export const INK = '#2b2630';

export interface ArtGradient {
  id: string;
  stops: readonly (readonly [number, string])[];
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
}

// Металл по ступеням: 1 бронза, 2 серебро, 3 золото, 4 платина с голубым отливом, 5 радужный
export const ART_GRADIENTS: readonly ArtGradient[] = [
  { id: 'ach-metal-1', stops: [[0, '#f0c9a0'], [0.5, '#c98b5a'], [1, '#7d4d2e']] },
  { id: 'ach-metal-2', stops: [[0, '#ffffff'], [0.5, '#cfd6e6'], [1, '#7d88a3']] },
  { id: 'ach-metal-3', stops: [[0, '#fff1bd'], [0.5, '#ffd066'], [1, '#e79a35']] },
  { id: 'ach-metal-4', stops: [[0, '#f5fbff'], [0.5, '#9fe3ff'], [1, '#3f8fd0']] },
  {
    id: 'ach-metal-5',
    stops: [[0, '#fff1bd'], [0.3, '#ff9bd2'], [0.65, '#8f6bff'], [1, '#52e0ff']],
    x1: 0,
    y1: 0,
    x2: 1,
    y2: 1,
  },
  { id: 'ach-bone', stops: [[0, '#fffaf0'], [0.55, '#f1e6d0'], [1, '#bfae91']] },
  { id: 'ach-ember', stops: [[0, '#ffe08a'], [0.5, '#ff8a3d'], [1, '#c4262e']] },
  { id: 'ach-crimson', stops: [[0, '#ff9bbd'], [0.5, '#e0455f'], [1, '#8f2342']] },
  { id: 'ach-violet', stops: [[0, '#d8bfff'], [0.5, '#8a5be0'], [1, '#43267f']] },
  { id: 'ach-azure', stops: [[0, '#b5e8ff'], [0.5, '#4da6e8'], [1, '#235c9c']] },
  { id: 'ach-steel', stops: [[0, '#f6f4fb'], [0.5, '#b9aecb'], [1, '#6f6585']] },
  {
    id: 'ach-prism',
    stops: [[0, '#ffe08a'], [0.25, '#ff9bd2'], [0.55, '#9b7bff'], [0.8, '#52e0ff'], [1, '#8bf0b8']],
    x1: 0,
    y1: 0,
    x2: 1,
    y2: 1,
  },
];

export const metal = (tier: number): string => `url(#ach-metal-${Math.min(5, Math.max(1, tier))})`;
export const grad = (name: string): string => `url(#ach-${name})`;

// Зеркало пути по вертикальной оси x=50 (команды M L C Q Z, только абсолютные)
export const mirror = (d: string): string => {
  let index = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (value) => {
    const next = index % 2 === 0 ? 100 - Number(value) : Number(value);
    index += 1;
    return String(Math.round(next * 100) / 100);
  });
};

// Фигура и её зеркальная пара
const pair = (shape: ArtShape): ArtShape[] => [shape, { ...shape, d: mirror(shape.d) }];

const EYE_GLOW = ['#7f4636', '#ff9a3d', '#ffd166', '#fff1bd', '#ffffff'] as const;

// Boss fighter: череп босса. 1 рожки и тусклые глаза, 2 рога крупнее и глаза горят, 3 рога в металлических
// кольцах и камень во лбу, 4 огненные языки за головой, 5 радужные крылья-аура и камень сияет
const bossFighter = (tier: number): ArtShape[] => {
  const shapes: ArtShape[] = [];
  if (tier >= 5) {
    shapes.push(
      ...pair({ d: 'M30 62C10 62 0 44 4 24C14 34 22 34 30 36C24 44 26 52 34 56Z', fill: grad('prism'), width: 2.4 }),
      ...pair({ d: 'M28 70C14 76 6 70 2 58C10 62 18 62 26 60Z', fill: grad('prism'), width: 2.2 }),
    );
  }
  if (tier >= 4) {
    shapes.push(
      { d: 'M38 36C32 24 38 14 42 4C48 14 46 22 50 14C54 22 52 14 58 4C62 14 68 24 62 36Z', fill: grad('ember'), width: 2.4 },
      { d: 'M44 34C42 28 46 22 50 18C54 22 58 28 56 34Z', fill: '#ffe08a', width: 1.6, solid: false },
    );
  }
  // Рог серпом: толстое основание у виска, дуга наружу и вверх, острый кончик
  const horn =
    tier === 1
      ? 'M32 54C16 54 10 42 18 26C20 36 28 42 38 44Z'
      : 'M30 54C6 56 0 28 16 6C14 30 24 42 40 44Z';
  shapes.push(...pair({ d: horn, fill: grad('bone'), width: 2.6 }));
  if (tier >= 2) shapes.push(...pair({ d: 'M10 38L22 40', stroke: INK, width: 1.6, solid: false }));
  if (tier >= 3) {
    // Металлические кольца на роге и колпачок на кончике
    shapes.push(...pair({ d: 'M5 34L21 38L20 44L4 40Z', fill: metal(tier), width: 1.8, solid: false }));
    shapes.push(...pair({ d: 'M16 6L19 14L13 16Z', fill: metal(tier), width: 1.6, solid: false }));
  }
  shapes.push(
    { d: 'M22 58A28 28 0 0 1 78 58V68Q78 75 70 77V86Q70 93 63 93H37Q30 93 30 86V77Q22 75 22 68Z', fill: grad('bone'), width: 3 },
    { d: 'M42 84V93M50 84V93M58 84V93', stroke: INK, width: 2, solid: false },
    { d: 'M50 70L45 79H55Z', fill: INK, stroke: INK, width: 1, solid: false },
  );
  // Глазницы злые, косые; зрачок разгорается со ступенью
  const glow = EYE_GLOW[tier - 1]!;
  shapes.push(
    ...pair({ d: 'M29 58L47 65L45 75L29 71Z', fill: INK, stroke: INK, width: 1, solid: false }),
    // Зрачки двумя кругами: mirror() не умеет относительные дуги из circle(), его результат был битым путём
    { d: circle(39, 68, tier >= 2 ? 4 : 3), fill: glow, stroke: 'none', width: 0, solid: false },
    { d: circle(61, 68, tier >= 2 ? 4 : 3), fill: glow, stroke: 'none', width: 0, solid: false },
  );
  if (tier >= 3) {
    shapes.push(
      { d: 'M50 26L59 38L50 50L41 38Z', fill: metal(tier), width: 2.2 },
      { d: 'M50 31L55 38L50 45L45 38Z', fill: grad('crimson'), width: 1.4, solid: false },
    );
  } else {
    shapes.push({ d: 'M50 33L46 44L52 52', stroke: '#7f4636', width: 2, solid: false });
  }
  if (tier >= 2) shapes.push(sparkle(90, 18, 8));
  if (tier >= 4) shapes.push(sparkle(10, 82, 7), sparkle(92, 70, 5));
  return shapes;
};


const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

// Звезда с нужным числом лучей вокруг (cx, cy)
const star = (points: number, outer: number, inner: number, cx = 50, cy = 52): string =>
  Array.from({ length: points * 2 }, (_, index) => {
    const angle = (index / (points * 2)) * Math.PI * 2;
    const radius = index % 2 === 0 ? outer : inner;
    return `${index === 0 ? 'M' : 'L'}${(cx + radius * Math.sin(angle)).toFixed(2)} ${(cy - radius * Math.cos(angle)).toFixed(2)}`;
  }).join('') + 'Z';

const rotate = (x: number, y: number, angle: number, cx: number, cy: number): [number, number] => {
  const rad = (angle * Math.PI) / 180;
  return [cx + x * Math.cos(rad) - y * Math.sin(rad), cy + x * Math.sin(rad) + y * Math.cos(rad)];
};
const polygon = (points: readonly (readonly [number, number])[]): string =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

// Меч клинком вверх из точки (cx, cy), повёрнутый на angle градусов; гарда и навершие из металла ступени
const sword = (cx: number, cy: number, angle: number, tier: number, scale = 1): ArtShape[] => {
  const place = (points: readonly (readonly [number, number])[]): string =>
    polygon(points.map(([x, y]) => rotate(x * scale, y * scale, angle, cx, cy)));
  const [px, py] = rotate(0, 22 * scale, angle, cx, cy);
  return [
    { d: place([[0, -44], [4.5, -36], [4.5, 0], [-4.5, 0], [-4.5, -36]]), fill: grad('steel'), width: 2.4 },
    { d: place([[-13, 0], [13, 0], [13, 5], [-13, 5]]), fill: metal(tier), width: 2.4 },
    { d: place([[-2.5, 5], [2.5, 5], [2.5, 18], [-2.5, 18]]), fill: WOOD, width: 2 },
    { d: circle(px, py, 3.6 * scale), fill: metal(tier), width: 2 },
  ];
};

// Крылья-аура: у всех пятых ступеней (радужные), за основной картинкой
const wings = (): ArtShape[] => [
  ...pair({ d: 'M28 60C8 60 0 42 4 22C14 32 22 34 30 36C24 44 26 52 34 56Z', fill: grad('prism'), width: 2.4 }),
  ...pair({ d: 'M28 72C14 78 6 72 2 60C10 64 18 64 26 62Z', fill: grad('prism'), width: 2.2 }),
];

// Лавровые ветви по бокам: с четвёртой ступени
const laurel = (): ArtShape[] => {
  const leaf = (x: number, y: number, tilt: number): ArtShape => ({
    d: `M${x} ${y}C${x - 9} ${y - 2} ${x - 12 + tilt} ${y - 9} ${x - 10 + tilt} ${y - 14}C${x - 2} ${y - 12} ${x + 2} ${y - 6} ${x} ${y}Z`,
    fill: '#8fd9a8',
    width: 1.8,
  });
  const left: ArtShape[] = [leaf(18, 82, 0), leaf(12, 68, 0), leaf(10, 54, 0), leaf(14, 40, 0)];
  return [...left, ...left.map((shape) => ({ ...shape, d: mirror(shape.d) }))];
};

// Общая «одежда» ступени: крылья позади (5), лавр (4+), искры поверх (2+)
const dress = (tier: number, body: ArtShape[]): ArtShape[] => [
  ...(tier >= 5 ? wings() : []),
  ...(tier >= 4 ? laurel() : []),
  ...body,
  ...(tier >= 2 ? [sparkle(90, 16, 8)] : []),
  ...(tier >= 4 ? [sparkle(10, 86, 7)] : []),
];

// Джекпот: золотая монета с красной семёркой и короной сверху
const jackpot = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: circle(50, 58, 33), fill: metal(tier), width: 3 },
    { d: circle(50, 58, 25), stroke: INK, width: 1.6, dash: '3 3', solid: false },
    { d: 'M34 44H67L47 80', stroke: INK, width: 15, solid: false },
    { d: 'M34 44H67L47 80', stroke: grad('crimson'), width: 9, solid: false },
  ];
  if (tier >= 2) body.push({ d: 'M37 44H64', stroke: PAPER, width: 2.4, solid: false });
  if (tier >= 3) {
    body.push(
      { d: 'M30 30L33 12L42 22L50 6L58 22L67 12L70 30Z', fill: metal(tier), width: 2.6 },
      { d: circle(50, 22, 3), fill: grad('crimson'), stroke: 'none', solid: false },
    );
  }
  if (tier >= 4) body.push({ d: circle(18, 38, 7), fill: metal(4), width: 2 }, { d: circle(84, 70, 6), fill: metal(4), width: 2 });
  return dress(tier, body);
};

// Приз 1000: мешок монет; со ступенью мешок толще, на нём камни, рядом россыпь
const prize1000 = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: 'M40 24H60L58 36C78 50 82 82 50 88C18 82 22 50 42 36Z', fill: '#d9a86c', width: 3 },
    { d: 'M36 38Q50 48 64 38', stroke: metal(tier), width: 5, solid: false },
    { d: 'M57 54Q50 48 43 54Q40 61 50 64Q60 67 57 74Q50 80 42 74M50 46V84', stroke: INK, width: 3.6, solid: false },
    { d: 'M36 24Q50 12 64 24Q50 30 36 24Z', fill: '#e6bd84', width: 2.6 },
  ];
  if (tier >= 2) body.push({ d: circle(20, 84, 8), fill: metal(tier), width: 2.2 }, { d: circle(84, 82, 7), fill: metal(tier), width: 2.2 });
  if (tier >= 3) body.push({ d: 'M50 30L56 36L50 42L44 36Z', fill: grad('crimson'), width: 1.8, solid: false });
  if (tier >= 4) body.push({ d: circle(70, 90, 6), fill: metal(tier), width: 2 }, { d: circle(30, 92, 5), fill: metal(tier), width: 2 });
  return dress(tier, body);
};

// Приз 500: столбик монет; сколько монет, зависит от ступени
const prize500 = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [];
  for (let index = 0; index < tier; index += 1) {
    const y = 76 - index * 13;
    body.push(
      { d: `M18 ${y}v11a32 10 0 0 0 64 0v-11Z`, fill: metal(Math.max(1, tier - 1)), width: 2.8 },
      { d: ellipse(50, y, 32, 10), fill: metal(tier), width: 2.8 },
      { d: ellipse(50, y, 19, 5.5), stroke: INK, width: 1.6, solid: false },
    );
  }
    return dress(tier, body);
};

// Рулетка: колесо с красными и бумажными клиньями, металлический обод, ступень добавляет камни и шарик
const spins = (tier: number): ArtShape[] => {
  const polar = (radius: number, angle: number): string =>
    `${(50 + radius * Math.sin(angle)).toFixed(2)} ${(54 - radius * Math.cos(angle)).toFixed(2)}`;
  const body: ArtShape[] = [{ d: circle(50, 54, 40), fill: metal(tier), width: 3 }];
  for (let index = 0; index < 8; index += 1) {
    const from = (index / 8) * Math.PI * 2;
    const to = ((index + 1) / 8) * Math.PI * 2;
    body.push({
      d: `M50 54L${polar(30, from)}A30 30 0 0 1 ${polar(30, to)}Z`,
      fill: index % 2 === 0 ? '#e0455f' : PAPER,
      stroke: INK,
      width: 1.6,
      solid: false,
    });
  }
  body.push(
    { d: circle(50, 54, 9), fill: metal(tier), width: 2.2, solid: false },
    { d: circle(50, 54, 3.2), fill: INK, stroke: 'none', solid: false },
    { d: 'M44 10L56 10L50 22Z', fill: INK, width: 1.6 },
  );
  if (tier >= 2) body.push({ d: circle(66, 30, 3.4), fill: '#fff', stroke: INK, width: 1.2, solid: false });
  if (tier >= 3) {
    for (let index = 0; index < 8; index += 1) {
      const angle = ((index + 0.5) / 8) * Math.PI * 2;
      body.push({ d: circle(50 + 36 * Math.sin(angle), 54 - 36 * Math.cos(angle), 2.2), fill: PAPER, stroke: 'none', solid: false });
    }
  }
  return dress(tier, body);
};

// Башня: ярусов столько, какая ступень; сверху зубцы, с третьей ступени крыша, флаг на шпиле
const towerFloor = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [];
  let top = 92;
  for (let index = 0; index < tier; index += 1) {
    const half = 24 - index * 3;
    const height = index === 0 ? 20 : 15;
    body.push({ d: `M${50 - half} ${top}V${top - height}H${50 + half}V${top}Z`, fill: index % 2 === 0 ? STONE : '#cdbfe0', width: 2.6 });
    if (index === 0) body.push({ d: `M44 ${top}V${top - 9}A6 6 0 0 1 56 ${top - 9}V${top}Z`, fill: INK, stroke: INK, width: 1, solid: false });
    else body.push({ d: `M47 ${top - 5}H53V${top - 11}H47Z`, fill: INK, stroke: INK, width: 1, solid: false });
    top -= height;
  }
  const half = 24 - (tier - 1) * 3 + 3;
  body.push({ d: `M${50 - half} ${top + 1}V${top - 6}H${50 - half + 5}V${top - 2}H${44}V${top - 6}H${56}V${top - 2}H${50 + half - 5}V${top - 6}H${50 + half}V${top + 1}Z`, fill: STONE, width: 2.4 });
  if (tier >= 3) body.push({ d: `M${50 - half + 3} ${top - 6}L50 ${top - 22}L${50 + half - 3} ${top - 6}Z`, fill: metal(tier), width: 2.6 });
  body.push({ d: `M50 ${tier >= 3 ? top - 22 : top - 6}V${tier >= 3 ? top - 34 : top - 20}`, stroke: INK, width: 2.6 }, {
    d: `M50 ${tier >= 3 ? top - 34 : top - 20}l16 5l-16 6Z`,
    fill: '#ff5f98',
    width: 2,
  });
  return dress(tier, body);
};

// Охотник на босса: двусторонний боевой топор, на лезвиях металл и камень
const towerBoss = (tier: number): ArtShape[] => {
  const blade = 'M47 20C18 12 8 34 16 54C28 46 38 46 47 50Z';
  const body: ArtShape[] = [
    { d: 'M46 10H54V94H46Z', fill: WOOD, width: 2.6 },
    ...pair({ d: blade, fill: metal(tier), width: 2.8 }),
    ...pair({ d: 'M44 26C30 24 22 34 24 44', stroke: INK, width: 1.6, solid: false }),
    { d: 'M50 6L56 14H44Z', fill: metal(tier), width: 2.2 },
  ];
  if (tier >= 2) body.push({ d: 'M46 70H54M46 78H54', stroke: INK, width: 2.2, solid: false });
  if (tier >= 3) body.push({ d: 'M50 28L55 36L50 44L45 36Z', fill: grad('crimson'), width: 1.8, solid: false });
  if (tier >= 4) body.push({ d: 'M44 94Q50 100 56 94', stroke: INK, width: 2.4, solid: false }, sparkle(50, 4, 6));
  return dress(tier, body);
};

// Уровень героя: стопка шевронов вверх, по одному на ступень, сверху звезда
const heroLevel = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [];
  for (let index = 0; index < tier; index += 1) {
    const y = 88 - index * 14;
    body.push({ d: `M20 ${y}L50 ${y - 20}L80 ${y}V${y + 11}L50 ${y - 9}L20 ${y + 11}Z`, fill: index === tier - 1 ? metal(tier) : metal(Math.max(1, tier - 1)), width: 2.6 });
  }
  if (tier >= 3) body.push({ d: star(5, 12, 5.2, 50, 88 - tier * 14 + 2), fill: metal(tier), width: 2.2 });
  return dress(tier, body);
};

// Отряд башни: героев на картинке столько, сколько ступеней; у четвёртой знамя, у пятой корона
const HERO_COLORS = ['#e08aa4', '#8fc9b8', '#e9a95a', '#8aa3e0', '#b58be0'] as const;
const hero = (cx: number, cy: number, scale: number, color: string, tier: number, crowned: boolean): ArtShape[] => {
  const x = (value: number): number => cx + (value - 50) * scale;
  const y = (value: number): number => cy + (value - 50) * scale;
  return [
    { d: `M${x(24)} ${y(96)}Q${x(24)} ${y(68)} ${x(50)} ${y(68)}Q${x(76)} ${y(68)} ${x(76)} ${y(96)}Z`, fill: color, width: 2.6 },
    { d: circle(x(50), y(52), 16 * scale), fill: '#e9bf94', width: 2.6 },
    { d: `M${x(34)} ${y(50)}A${16 * scale} ${16 * scale} 0 0 1 ${x(66)} ${y(50)}Q${x(50)} ${y(42)} ${x(34)} ${y(50)}Z`, fill: crowned ? metal(tier) : '#9aa3b5', stroke: INK, width: 2, solid: false },
    { d: circle(x(44), y(54), 1.8 * scale), fill: INK, stroke: 'none', solid: false },
    { d: circle(x(56), y(54), 1.8 * scale), fill: INK, stroke: 'none', solid: false },
  ];
};
const towerSquad = (tier: number): ArtShape[] => {
  const spots: Record<number, readonly (readonly [number, number, number])[]> = {
    1: [[50, 52, 1.05]],
    2: [[33, 56, 0.85], [67, 56, 0.85]],
    3: [[26, 58, 0.72], [74, 58, 0.72], [50, 56, 0.95]],
    4: [[22, 56, 0.62], [78, 56, 0.62], [40, 60, 0.82], [62, 60, 0.82]],
    5: [[22, 54, 0.56], [78, 54, 0.56], [36, 58, 0.72], [64, 58, 0.72], [50, 60, 0.92]],
  };
  const body: ArtShape[] = [];
  if (tier >= 4) body.push({ d: 'M26 10V70', stroke: INK, width: 3 }, { d: 'M26 12L66 20L26 34Z', fill: grad('crimson'), width: 2.4 });
  (spots[tier] ?? spots[1]!).forEach(([cx, cy, scale], index) => {
    body.push(...hero(cx, cy, scale, HERO_COLORS[index % HERO_COLORS.length]!, tier, false));
  });
  if (tier >= 3) body.push({ d: 'M38 22L41 10L46 17L50 6L54 17L59 10L62 22Z', fill: metal(tier), width: 2.2 });
  return dress(tier, body);
};

// Победы в дуэлях: скрещённые мечи на малом щите, сверху корона с третьей ступени
const duelWins = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: 'M22 32H78V58Q78 82 50 95Q22 82 22 58Z', fill: grad('crimson'), width: 2.8 },
    { d: 'M29 39H71V58Q71 76 50 87Q29 76 29 58Z', stroke: metal(tier), width: 2.2, solid: false },
    ...sword(50, 64, 42, tier, 1.05),
    ...sword(50, 64, -42, tier, 1.05),
  ];
  if (tier >= 3) body.push({ d: 'M36 26L39 10L45 18L50 6L55 18L61 10L64 26Z', fill: metal(tier), width: 2.4 });
  return dress(tier, body);
};

// Победы над ботом: сломанный бот; со ступенью к нему приходит победный венец
const botWins = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: 'M24 36H76Q80 36 80 40V76Q80 80 76 80H24Q20 80 20 76V40Q20 36 24 36Z', fill: STONE, width: 3 },
    { d: 'M20 50H12V68H20M80 50H88V68H80', fill: STONE, width: 2.4 },
    { d: 'M28 48L42 62M42 48L28 62M58 48L72 62M72 48L58 62', stroke: INK, width: 3.6, solid: false },
    { d: 'M32 72L38 67L44 72L50 67L56 72L62 67L68 72', stroke: INK, width: 2.6, solid: false },
    { d: 'M56 36L50 48L60 55L53 68', stroke: '#ff5f98', width: 2.6, solid: false },
  ];
  if (tier >= 2) body.push({ d: 'M36 36V28L42 22', stroke: INK, width: 2.6 }, { d: circle(44, 20, 3), fill: '#ff9bbd', width: 1.6 });
  if (tier >= 3) {
    body.push(
      { d: 'M28 34L31 16L40 26L50 10L60 26L69 16L72 34Z', fill: metal(tier), width: 2.6 },
      { d: circle(50, 26, 3), fill: grad('crimson'), stroke: 'none', solid: false },
    );
  }
  if (tier >= 4) body.push({ d: 'M34 88H66', stroke: metal(tier), width: 5 });
  return dress(tier, body);
};

// Серия побед над ботом: молния с электрическими дугами; со ступенью растёт и множится
const botStreak = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [];
  if (tier >= 3) body.push({ d: circle(50, 52, 40), stroke: grad('prism'), width: 3, dash: '8 6', solid: false });
  if (tier >= 4) body.push({ d: 'M22 30L10 56H20L14 78L32 50H22Z', fill: metal(3), width: 2.2 }, { d: 'M78 30L90 56H80L86 78L68 50H78Z', fill: metal(3), width: 2.2 });
  body.push(
    { d: 'M60 4L22 56H46L36 96L80 38H55Z', fill: metal(tier), width: 3 },
    { d: 'M57 16L36 46H50', stroke: PAPER, width: 2.8, solid: false },
  );
  if (tier >= 2) body.push({ d: 'M14 30H28M8 44H20M70 74H88M76 86H92', stroke: metal(tier), width: 3, solid: false });
  return dress(tier, body);
};

// Победа над сильным: рогатый шлем великана; рога и камни растут со ступенью
const duelStronger = (tier: number): ArtShape[] => {
  const horn = tier >= 3 ? 'M26 50C4 48 2 22 14 6C16 28 28 36 38 38Z' : 'M26 48C12 46 8 28 16 16C18 30 28 34 34 38Z';
  const body: ArtShape[] = [
    ...pair({ d: horn, fill: BONE, width: 2.6 }),
    { d: 'M24 56A26 26 0 0 1 76 56V84H24Z', fill: metal(Math.max(1, tier - 1)), width: 3 },
    { d: 'M32 64H68V73H32Z', fill: INK, stroke: INK, width: 1, solid: false },
    { d: 'M47 56H53V84H47Z', fill: metal(tier), width: 2, solid: false },
    { d: 'M30 56A20 20 0 0 1 70 56', stroke: PAPER, width: 2.4, solid: false },
  ];
  if (tier >= 2) body.push({ d: circle(41, 69, 2.4), fill: '#ff9a3d', stroke: 'none', solid: false }, { d: circle(59, 69, 2.4), fill: '#ff9a3d', stroke: 'none', solid: false });
  if (tier >= 3) body.push({ d: 'M50 34L58 46L50 56L42 46Z', fill: metal(tier), width: 2.2 }, { d: 'M50 40L54 46L50 51L46 46Z', fill: grad('crimson'), stroke: 'none', solid: false });
  return dress(tier, body);
};

// Сыграно дуэлей: золотое «VS»; со ступенью металл и скрещённые клинки под буквами
const duelsPlayed = (tier: number): ArtShape[] => {
  const V = 'M14 26L29 70L44 26';
  const S = 'M84 34Q82 23 70 23Q57 23 57 34Q57 44 70 48Q84 52 84 62Q84 73 70 73Q57 73 55 62';
  const body: ArtShape[] = [
    { d: V, stroke: INK, width: 15 },
    { d: S, stroke: INK, width: 15 },
    { d: V, stroke: metal(tier), width: 9, solid: false },
    { d: S, stroke: metal(tier), width: 9, solid: false },
    { d: 'M30 86H70', stroke: metal(tier), width: 4 },
  ];
  if (tier >= 3) body.push({ d: 'M34 92L66 80M66 92L34 80', stroke: grad('steel'), width: 3, solid: false });
  return dress(tier, body);
};

// Победа над боссом: кубок; со ступенью металл, ручки шире, камень, постамент
const bossWins = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: 'M30 26C10 26 10 54 34 58M70 26C90 26 90 54 66 58', stroke: INK, width: 5 },
    { d: 'M28 18H72V44Q72 66 50 68Q28 66 28 44Z', fill: metal(tier), width: 3 },
    { d: 'M38 26V44', stroke: PAPER, width: 3, solid: false },
    { d: 'M44 68H56V80H44Z', fill: metal(Math.max(1, tier - 1)), width: 2.4 },
    { d: 'M28 80H72V92H28Z', fill: metal(tier), width: 2.6 },
  ];
  if (tier >= 2) body.push({ d: 'M34 86H66', stroke: INK, width: 1.8, solid: false });
  if (tier >= 3) body.push({ d: 'M50 28L58 40L50 52L42 40Z', fill: grad('crimson'), width: 2, solid: false });
  return dress(tier, body);
};

// Первым в бой: капля крови, ступень добавляет брызги, кинжал и блеск
const bossFirst = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: 'M50 14C50 14 22 46 22 66A28 28 0 0 0 78 66C78 46 50 14 50 14Z', fill: grad('crimson'), width: 3 },
    { d: 'M36 64Q36 76 46 82', stroke: '#fff', width: 3.4, solid: false },
  ];
  if (tier >= 2) body.push({ d: circle(14, 40, 5), fill: grad('crimson'), width: 2.2 }, { d: circle(88, 56, 4), fill: grad('crimson'), width: 2 });
  if (tier >= 3) body.push({ d: 'M76 10C76 10 66 22 66 29A10 10 0 0 0 86 29C86 22 76 10 76 10Z', fill: metal(tier), width: 2.2 });
  return dress(tier, body);
};

// Последний удар: меч, воткнутый сверху вниз, за ним вспышка, которая со ступенью разрастается
const bossLastHit = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: star(8 + tier, 26 + tier * 3, 12 + tier * 1.5, 50, 56), fill: PAPER, width: 2.2, solid: false },
    { d: 'M50 96L42 66V26H58V66Z', fill: grad('steel'), width: 2.6 },
    { d: 'M50 88L50 30', stroke: '#fff', width: 1.6, solid: false },
    { d: 'M32 22H68V30H32Z', fill: metal(tier), width: 2.6 },
    { d: 'M46 8H54V22H46Z', fill: WOOD, width: 2.2 },
    { d: circle(50, 6, 4.4), fill: metal(tier), width: 2.2 },
  ];
  if (tier >= 3) body.push({ d: 'M44 40L56 40M44 50L56 50', stroke: INK, width: 1.8, solid: false });
  return dress(tier, body);
};

// MVP: звезда; со ступенью металл, камень в центре, корона, звёздочки по кругу
const bossMvp = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: star(5, 44, 19), fill: metal(tier), width: 3 },
    { d: 'M50 24L56 40', stroke: PAPER, width: 3, solid: false },
  ];
  if (tier >= 2) body.push({ d: star(5, 26, 11), stroke: INK, width: 1.6, solid: false });
  if (tier >= 3) body.push({ d: circle(50, 52, 8), fill: grad('crimson'), width: 2, solid: false });
  if (tier >= 4) body.push({ d: 'M34 18L37 4L44 12L50 0L56 12L63 4L66 18Z', fill: metal(tier), width: 2.2 });
  return dress(tier, body);
};

// Призыватель: руническое кольцо с пентаграммой; со ступенью второе кольцо, камень, огонь
const bossSummoner = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    { d: circle(50, 52, 40), fill: grad('violet'), width: 3 },
    { d: circle(50, 52, 32), stroke: metal(tier), width: 2.6, solid: false },
    { d: star(5, 29, 11.5), fill: metal(tier), width: 2.4 },
    { d: circle(50, 52, 6), fill: grad('crimson'), width: 2, solid: false },
  ];
  if (tier >= 2) body.push({ d: circle(50, 52, 38), stroke: INK, width: 1.4, dash: '2 5', solid: false });
  if (tier >= 3) {
    for (let index = 0; index < 5; index += 1) {
      const angle = (index / 5) * Math.PI * 2;
      body.push({ d: circle(50 + 32 * Math.sin(angle), 52 - 32 * Math.cos(angle), 3.2), fill: grad('ember'), width: 1.6, solid: false });
    }
  }
  if (tier >= 4) body.push({ d: 'M34 16C38 6 44 12 50 0C56 12 62 6 66 16Z', fill: grad('ember'), width: 2.2 });
  return dress(tier, body);
};

// Мастер критов: слои взрыва, каждая ступень добавляет слой
const bossCrit = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [{ d: star(10, 46, 27), fill: grad('crimson'), width: 3 }];
  if (tier >= 2) body.push({ d: star(10, 36, 22), fill: grad('ember'), width: 2.2, solid: false });
  body.push({ d: star(10, 26, 16), fill: metal(tier), width: 2.4, solid: false });
  body.push({ d: circle(50, 52, 9), fill: PAPER, width: 2.2, solid: false });
  if (tier >= 3) body.push({ d: 'M50 46V54M50 57V59', stroke: INK, width: 3, solid: false });
  return dress(tier, body);
};

// Малый отряд: три клинка веером за малым щитом
const bossSquad = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    ...sword(50, 62, 0, tier, 1.05),
    ...sword(50, 64, 34, tier, 0.9),
    ...sword(50, 64, -34, tier, 0.9),
    { d: 'M28 54H72V68Q72 86 50 94Q28 86 28 68Z', fill: grad('crimson'), width: 2.8 },
    { d: 'M35 60H65V68Q65 80 50 86Q35 80 35 68Z', stroke: metal(tier), width: 2, solid: false },
  ];
  if (tier >= 3) body.push({ d: star(5, 9, 4, 50, 72), fill: metal(tier), width: 1.6, solid: false });
  return dress(tier, body);
};

// Хелпер (кооп-пати на боссов): два скрещённых щита-крыла со звездой поддержки
const towerHelps = (tier: number): ArtShape[] => {
  const body: ArtShape[] = [
    ...sword(50, 58, -32, tier, 0.88),
    ...sword(50, 58, 32, tier, 0.88),
    { d: 'M24 38H76V58Q76 80 50 92Q24 80 24 58Z', fill: grad('azure'), width: 2.8 },
    { d: 'M32 45H68V58Q68 74 50 83Q32 74 32 58Z', stroke: metal(tier), width: 2.2, solid: false },
    { d: star(5, 12, 5, 50, 61), fill: metal(tier), width: 1.8, solid: false },
  ];
  if (tier >= 3) body.push({ d: circle(50, 26, 7), fill: grad('ember'), width: 2, solid: false });
  if (tier >= 4) body.push({ d: 'M36 22Q50 10 64 22', stroke: metal(tier), width: 2.4, solid: false });
  return dress(tier, body);
};

export const TIERED_ART: Readonly<Record<string, (tier: number) => ArtShape[]>> = {
  jackpot,
  prize1000,
  prize500,
  spins,
  'tower-floor': towerFloor,
  'tower-boss': towerBoss,
  'hero-level': heroLevel,
  'tower-squad': towerSquad,
  'tower-helps': towerHelps,
  'duel-wins': duelWins,
  'bot-wins': botWins,
  'bot-streak': botStreak,
  'duel-stronger': duelStronger,
  'duels-played': duelsPlayed,
  'boss-fights': bossFighter,
  'boss-wins': bossWins,
  'boss-first': bossFirst,
  'boss-last-hit': bossLastHit,
  'boss-mvp': bossMvp,
  'boss-summoner': bossSummoner,
  'boss-crit': bossCrit,
  'boss-squad': bossSquad,
};

export const artShapes = (category: string, tier: number): ArtShape[] => TIERED_ART[category]?.(tier) ?? [];
