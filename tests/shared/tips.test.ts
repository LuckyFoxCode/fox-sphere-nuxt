import { describe, expect, it } from 'vitest';
import { BOSSES } from '../../shared/bosses';
import { HEROES } from '../../shared/heroes';
import {
  OVERLAY_TIPS,
  TIP_INTERVAL_MAX_MS,
  TIP_INTERVAL_MIN_MS,
  TIP_RETRY_MS,
  TIP_SHOW_MS,
  createShuffleBag,
  formatBossTip,
  formatHeroTip,
  formatTipNumber,
  isOverlayBusyForTips,
  pickTipDelayMs,
  resolveLiveTipValue,
  shuffleItems,
  type TipLiveItem,
} from '../../shared/tips';
import { isWidgetId } from '../../shared/widgets';

const makeRng = (values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length]!;
};

describe('overlay tips catalog', () => {
  it('has unique ids and covers all four template kinds', () => {
    const ids = OVERLAY_TIPS.map((tip) => tip.id);
    expect(new Set(ids).size).toBe(ids.length);
    const kinds = new Set(OVERLAY_TIPS.map((tip) => tip.kind));
    expect(kinds).toEqual(new Set(['command', 'catalog', 'live', 'site']));
  });

  it('includes the expected chat commands and widget registration', () => {
    const commands = OVERLAY_TIPS
      .filter((tip) => tip.kind === 'command')
      .map((tip) => tip.command);
    expect(commands).toEqual(['!tower', '!duel', '!spin', '!fish', '!profile']);
    expect(isWidgetId('tips')).toBe(true);
  });

  it('uses sensible timing constants', () => {
    expect(TIP_SHOW_MS).toBeGreaterThanOrEqual(6_000);
    expect(TIP_SHOW_MS).toBeLessThanOrEqual(8_000);
    expect(TIP_INTERVAL_MIN_MS).toBe(15 * 60_000);
    expect(TIP_INTERVAL_MAX_MS).toBe(20 * 60_000);
    expect(TIP_RETRY_MS).toBeGreaterThan(0);
  });
});

describe('pickTipDelayMs', () => {
  it('returns values within the configured range and clamps random bounds', () => {
    expect(pickTipDelayMs(() => 0)).toBe(TIP_INTERVAL_MIN_MS);
    expect(pickTipDelayMs(() => 1)).toBe(TIP_INTERVAL_MAX_MS);
    expect(pickTipDelayMs(() => 0.5)).toBe((TIP_INTERVAL_MIN_MS + TIP_INTERVAL_MAX_MS) / 2);
    expect(pickTipDelayMs(() => -2, 1000, 2000)).toBe(1000);
    expect(pickTipDelayMs(() => 2, 1000, 2000)).toBe(2000);
    expect(pickTipDelayMs(() => 0.5, 2000, 1000)).toBe(1500);
  });
});

describe('shuffleItems and createShuffleBag', () => {
  it('shuffles without mutating the source array', () => {
    const source = [1, 2, 3, 4];
    const shuffled = shuffleItems(source, makeRng([0.1, 0.7, 0.3]));
    expect(source).toEqual([1, 2, 3, 4]);
    expect(shuffled).toHaveLength(4);
    expect([...shuffled].sort()).toEqual([1, 2, 3, 4]);
  });

  it('returns null for an empty shuffle bag', () => {
    const bag = createShuffleBag<string>([]);
    expect(bag.next()).toBeNull();
  });

  it('deals every item once per round and avoids immediate repeat across rounds', () => {
    const items = ['a', 'b', 'c'];
    const rng = makeRng([0.99, 0.5, 0.1, 0.99, 0.5, 0.1, 0.2]);
    const bag = createShuffleBag(items, rng);

    const round1 = [bag.next(), bag.next(), bag.next()];
    expect(new Set(round1)).toEqual(new Set(items));

    const round2First = bag.next();
    expect(round2First).not.toBe(round1[2]);

    const round2 = [round2First, bag.next(), bag.next()];
    expect(new Set(round2)).toEqual(new Set(items));
  });

  it('handles single-item bags', () => {
    const bag = createShuffleBag(['only']);
    expect(bag.next()).toBe('only');
    expect(bag.next()).toBe('only');
  });
});

describe('catalog formatters', () => {
  it('formats free and paid heroes', () => {
    const freeHero = HEROES.find((hero) => hero.price === 0)!;
    const paidHero = HEROES.find((hero) => hero.price > 0)!;

    const freeEntry = formatHeroTip(freeHero);
    expect(freeEntry.kind).toBe('hero');
    expect(freeEntry.imageSrc).toBeNull();
    expect(freeEntry.detail).toContain('Starter');

    const paidEntry = formatHeroTip(paidHero);
    expect(paidEntry.kind).toBe('hero');
    expect(paidEntry.detail).toContain(`${paidHero.price} coins`);
  });

  it('formats bosses with lightweight portrait path and floor number', () => {
    const boss = BOSSES[0]!;
    const entry = formatBossTip(boss);
    expect(entry.kind).toBe('boss');
    expect(entry.imageSrc).toBe(`/assets/bosses/${boss.id}/portrait.webp`);
    expect(entry.detail).toContain('Floor 5');

    const unmapped = formatBossTip({ ...boss, id: 'custom_boss', name: 'Custom Boss' });
    expect(unmapped.detail).toBe('Tower boss');
  });
});

describe('live tip formatting', () => {
  const holdersTip = OVERLAY_TIPS.find((tip): tip is TipLiveItem => tip.id === 'live-holders')!;
  const coinsTip = OVERLAY_TIPS.find((tip): tip is TipLiveItem => tip.id === 'live-circulation')!;

  it('formats numbers with en-US grouping and clamps negatives', () => {
    expect(formatTipNumber(12345)).toBe('12,345');
    expect(formatTipNumber(-10)).toBe('0');
    expect(formatTipNumber(42.6)).toBe('43');
  });

  it('returns null when live stats are missing, invalid, or zero', () => {
    expect(resolveLiveTipValue(holdersTip, null)).toBeNull();
    expect(resolveLiveTipValue(holdersTip, { holders: 0, circulation: 100 })).toBeNull();
    expect(resolveLiveTipValue(coinsTip, { holders: 5, circulation: Number.NaN })).toBeNull();
    expect(resolveLiveTipValue(holdersTip, { holders: 128, circulation: 54321 })).toBe('128');
    expect(resolveLiveTipValue(coinsTip, { holders: 128, circulation: 54321 })).toBe('54,321');
  });
});

describe('isOverlayBusyForTips', () => {
  const quiet = {
    stageOwner: null,
    raidBossActive: false,
    lotteryClaimed: false,
    rouletteBusy: false,
    hasAlert: false,
  };

  it('is false when everything is quiet', () => {
    expect(isOverlayBusyForTips(quiet)).toBe(false);
  });

  it('is true when any busy flag is set', () => {
    expect(isOverlayBusyForTips({ ...quiet, stageOwner: 'tower' })).toBe(true);
    expect(isOverlayBusyForTips({ ...quiet, raidBossActive: true })).toBe(true);
    expect(isOverlayBusyForTips({ ...quiet, lotteryClaimed: true })).toBe(true);
    expect(isOverlayBusyForTips({ ...quiet, rouletteBusy: true })).toBe(true);
    expect(isOverlayBusyForTips({ ...quiet, hasAlert: true })).toBe(true);
  });
});
