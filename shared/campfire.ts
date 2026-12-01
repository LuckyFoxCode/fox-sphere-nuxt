// Костёр рождественской темы: герои зрителей собираются греться и подходят друг к другу по @упоминанию.
// Здесь только чистая логика (выбор места, разбор @, случайные паузы и фразы): Phaser и таймеры живут в app/.
import type { SeasonIntensity } from './seasons';

/** Где стоит костёр, в процентах ширины кадра: по центру нижней полосы */
export const CAMPFIRE_X_PERCENT = 50;

/** Места вокруг костра: смещения от центра в процентах ширины. Больше героев просто гуляют дальше */
export const CAMPFIRE_SLOT_OFFSETS = [-5, 5, -9.5, 9.5, -14, 14, -18.5, 18.5] as const;

/** Сколько герой греется, мс */
export const CAMPFIRE_WARM_MS = { min: 10_000, max: 15_000 } as const;
/** Сколько герой стоит рядом с тем, к кому подошёл по @, мс */
export const VISIT_HOLD_MS = { min: 6_000, max: 9_000 } as const;
/** Расстояние между двумя героями, которые сошлись по @, в процентах ширины */
export const VISIT_GAP_PERCENT = 6;

/** Чат молчит дольше этого — герои сами тянутся к костру, мс */
export const CAMPFIRE_QUIET_MS = 60_000;
/** Как часто режиссёр костра решает, звать ли греться, мс */
export const CAMPFIRE_TICK_MS = { min: 20_000, max: 45_000 } as const;

/** Короткие реплики того, кто зовёт греться. Реплика видна в обычном пузыре над героем */
export const CAMPFIRE_CALLS = [
  'Идите греться!',
  'Тут тепло, садитесь',
  'Подходите к огню',
  'Замёрз, давайте к костру',
  'Кто со мной погреться?',
  'Костёр зовёт',
  'Чат уснул, пойдём греться',
  'Подкину дров, идёмте',
] as const;

export type CampfireHero = { userId: string; username: string; displayName: string };

export type CampfireBehavior = {
  /** Зовут греться, когда чат молчит */
  gatherOnQuiet: boolean;
  /** Редко зовут греться и во время живого чата */
  randomWarm: boolean;
  /** Сколько героев откликается на один зов */
  maxFollowers: number;
  /** Шанс, что очередной тик режиссёра что-то запустит, когда чат НЕ молчит */
  activeChatChance: number;
};

export const campfireBehavior = (intensity: SeasonIntensity): CampfireBehavior =>
  intensity === 'full'
    ? { gatherOnQuiet: true, randomWarm: true, maxFollowers: 4, activeChatChance: 0.25 }
    : { gatherOnQuiet: true, randomWarm: false, maxFollowers: 2, activeChatChance: 0 };

const between = (range: { min: number; max: number }, random: () => number): number =>
  Math.round(range.min + random() * (range.max - range.min));

export const randomWarmMs = (random: () => number = Math.random): number => between(CAMPFIRE_WARM_MS, random);
export const randomVisitMs = (random: () => number = Math.random): number => between(VISIT_HOLD_MS, random);
export const randomTickMs = (random: () => number = Math.random): number => between(CAMPFIRE_TICK_MS, random);

export const pickCall = (random: () => number = Math.random): string =>
  CAMPFIRE_CALLS[Math.min(CAMPFIRE_CALLS.length - 1, Math.floor(random() * CAMPFIRE_CALLS.length))]!;

/** Центр слота в процентах ширины кадра */
export const slotX = (slot: number): number => CAMPFIRE_X_PERCENT + CAMPFIRE_SLOT_OFFSETS[slot]!;

/** Свободное место, ближайшее к `fromX` (или первое подходящее); `null`, если весь круг занят */
export const pickFreeSlot = (taken: ReadonlySet<number>, fromX: number = CAMPFIRE_X_PERCENT): number | null => {
  let best: number | null = null;
  let bestDistance = Infinity;
  for (let slot = 0; slot < CAMPFIRE_SLOT_OFFSETS.length; slot++) {
    if (taken.has(slot)) continue;
    const distance = Math.abs(slotX(slot) - fromX);
    if (distance < bestDistance) {
      best = slot;
      bestDistance = distance;
    }
  }
  return best;
};

/**
 * Где встретятся двое после @упоминания: каждый идёт навстречу к середине между ними и встаёт на расстоянии
 * `gap` друг от друга, автор со своей стороны. Точки не выходят за границы полосы.
 */
export const meetingPoints = (
  authorX: number,
  targetX: number,
  gap: number = VISIT_GAP_PERCENT,
): { author: number; target: number } => {
  const middle = Math.min(95 - gap / 2, Math.max(5 + gap / 2, (authorX + targetX) / 2));
  const side = authorX >= targetX ? 1 : -1;
  return { author: middle + (side * gap) / 2, target: middle - (side * gap) / 2 };
};

const MENTION = /(?:^|[^\p{L}\p{N}_])@([\p{L}\p{N}_]+)/gu;

/**
 * Кого из героев на полосе упомянули через @ник. Ник сверяется с логином и с отображаемым именем без
 * учёта регистра. Автор исключается, повторы убираются, порядок — как в тексте.
 */
export const findMentionedUserIds = (
  text: string,
  authorId: string,
  heroes: readonly CampfireHero[],
): string[] => {
  const found: string[] = [];
  for (const match of text.matchAll(MENTION)) {
    const name = match[1]!.toLowerCase();
    const hero = heroes.find(
      (item) => item.userId !== authorId && (item.username.toLowerCase() === name || item.displayName.toLowerCase() === name),
    );
    if (hero && !found.includes(hero.userId)) found.push(hero.userId);
  }
  return found;
};

/**
 * Кого позвать к костру: случайные герои из свободных (не греются сейчас), без того, кто зовёт.
 * `random` подмешивается для тестов.
 */
export const pickFollowers = (
  candidates: readonly string[],
  caller: string,
  max: number,
  random: () => number = Math.random,
): string[] => {
  const pool = candidates.filter((id) => id !== caller);
  const picked: string[] = [];
  while (pool.length > 0 && picked.length < max) {
    const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    picked.push(pool.splice(index, 1)[0]!);
  }
  return picked;
};
