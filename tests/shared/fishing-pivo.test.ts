import { describe, expect, it } from 'vitest';
import {
  FISH_CATCHES,
  FISH_CATCH_IDS,
  FISH_CATCH_WEIGHTS,
  FISH_MESSAGE_VARIANTS,
  FISH_TOTAL_WEIGHT,
  fishCatchMessage,
  pickCatch,
} from '../../shared/fishing';
import { MESSAGES } from '../../shared/i18n';
import {
  PIVO_OUTCOME_WEIGHTS,
  PIVO_TIER_LABELS,
  PIVO_TIER_THRESHOLDS,
  getGoldenBeerTier,
  goldenBeerArtPath,
  goldenBeerTierLabel,
  pickPivoOutcome,
} from '../../shared/pivo';

const roll = (value: number) => () => value;

describe('рыбалка', () => {
  it('сумма весов 1000', () => {
    expect(FISH_TOTAL_WEIGHT).toBe(1000);
  });

  it('у каждого улова есть описание', () => {
    for (const id of FISH_CATCH_IDS) {
      expect(FISH_CATCHES[id]).toBeDefined();
    }
  });

  it('границы выбора: первый, переход и последний улов', () => {
    expect(pickCatch(roll(0))).toBe('empty');
    expect(pickCatch(roll(FISH_CATCH_WEIGHTS.empty - 1))).toBe('empty');
    expect(pickCatch(roll(FISH_CATCH_WEIGHTS.empty))).toBe('coins25');
    expect(pickCatch(roll(FISH_TOTAL_WEIGHT - 1))).toBe('bank200');
  });
});

describe('!pivo', () => {
  it('веса дают 1000, золото 5%', () => {
    expect(PIVO_OUTCOME_WEIGHTS.regular + PIVO_OUTCOME_WEIGHTS.golden).toBe(1000);
    expect(PIVO_OUTCOME_WEIGHTS.golden).toBe(50);
  });

  it('золото выпадает ровно с порога обычного', () => {
    expect(pickPivoOutcome(roll(PIVO_OUTCOME_WEIGHTS.regular - 1))).toBe('regular');
    expect(pickPivoOutcome(roll(PIVO_OUTCOME_WEIGHTS.regular))).toBe('golden');
  });

  it('ступени золотого пива растут по счётчику', () => {
    expect(getGoldenBeerTier(0)).toBe(0);
    expect(getGoldenBeerTier(1)).toBe(1);
    expect(getGoldenBeerTier(3)).toBe(2);
    expect(getGoldenBeerTier(13)).toBe(PIVO_TIER_THRESHOLDS.length);
    expect(getGoldenBeerTier(1000)).toBe(PIVO_TIER_THRESHOLDS.length);
  });

  it('подписи ступеней соответствуют числу порогов', () => {
    expect(PIVO_TIER_LABELS).toHaveLength(PIVO_TIER_THRESHOLDS.length);
    expect(goldenBeerTierLabel(0)).toBe(PIVO_TIER_LABELS[0]);
    expect(goldenBeerTierLabel(5)).toBe('legendary');
  });
});

describe('рыбалка: запасные ветки и тексты', () => {
  it('слишком большой бросок не выходит за последний улов', () => {
    expect(pickCatch(roll(FISH_TOTAL_WEIGHT + 100))).toBe('bank200');
  });

  it('каждый улов превращается в непустой текст с именем зрителя', () => {
    const texts = MESSAGES.en.fish;
    for (const id of FISH_CATCH_IDS) {
      const text = fishCatchMessage(texts, FISH_CATCHES[id], 'Fox', 0);
      expect(text).toContain('Fox');
    }
  });

  it('вариант фразы идёт по кругу', () => {
    const texts = MESSAGES.en.fish;
    const coins = FISH_CATCHES.coins25;
    expect(fishCatchMessage(texts, coins, 'Fox', FISH_MESSAGE_VARIANTS)).toBe(
      fishCatchMessage(texts, coins, 'Fox', 0),
    );
  });
});

describe('!pivo: картинка ступени', () => {
  it('путь к картинке строится по номеру ступени', () => {
    expect(goldenBeerArtPath(3)).toBe('/assets/achievements/pivo/tier-3.webp');
  });
});
