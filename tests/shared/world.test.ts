import { describe, expect, it } from 'vitest';
import {
  DAY_SCHEDULES,
  PHASE_TRANSITION_HALF_MIN,
  defaultWorldSettings,
  formatScheduleMinutes,
  getCalendarSeason,
  getCampfireLevel,
  getNightFactor,
  isDayPhase,
  isDayPhaseMode,
  isWorldSeason,
  isWorldSeasonMode,
  parseWorldSettingsJson,
  parseWorldUpdate,
  pureDayWeights,
  resolveDaylight,
  resolveWorld,
  resolveWorldSeason,
  toWorldSettings,
} from '../../shared/world';

const localDate = (month: number, day: number, hours = 12, minutes = 0, seconds = 0) =>
  new Date(2026, month - 1, day, hours, minutes, seconds);

describe('shared/world guards and parsing', () => {
  it('validates seasons, modes, and day phases', () => {
    expect(isWorldSeason('winter')).toBe(true);
    expect(isWorldSeason('autumn')).toBe(true);
    expect(isWorldSeason('auto')).toBe(false);
    expect(isWorldSeason(123)).toBe(false);

    expect(isWorldSeasonMode('off')).toBe(true);
    expect(isWorldSeasonMode('auto')).toBe(true);
    expect(isWorldSeasonMode('spring')).toBe(true);
    expect(isWorldSeasonMode('halloween')).toBe(false);

    expect(isDayPhase('morning')).toBe(true);
    expect(isDayPhase('night')).toBe(true);
    expect(isDayPhase('auto')).toBe(false);

    expect(isDayPhaseMode('auto')).toBe(true);
    expect(isDayPhaseMode('sunset')).toBe(true);
    expect(isDayPhaseMode('midnight')).toBe(false);
  });

  it('normalizes settings from arbitrary values and JSON', () => {
    expect(defaultWorldSettings()).toEqual({ season: 'off', dayPhase: 'auto', intensity: 'light' });
    expect(toWorldSettings(null)).toEqual(defaultWorldSettings());
    expect(toWorldSettings('invalid')).toEqual(defaultWorldSettings());
    expect(toWorldSettings({ season: 'summer', dayPhase: 'sunset', intensity: 'full' })).toEqual({
      season: 'summer',
      dayPhase: 'sunset',
      intensity: 'full',
    });
    expect(toWorldSettings({ season: 'bogus', dayPhase: 'bogus', intensity: 'bogus' })).toEqual(
      defaultWorldSettings(),
    );

    expect(parseWorldSettingsJson(null)).toEqual(defaultWorldSettings());
    expect(parseWorldSettingsJson('{broken')).toEqual(defaultWorldSettings());
    expect(parseWorldSettingsJson(JSON.stringify({ season: 'auto', intensity: 'full' }))).toEqual({
      season: 'auto',
      dayPhase: 'auto',
      intensity: 'full',
    });
  });

  it('validates admin world update payloads', () => {
    expect(parseWorldUpdate(null)).toBeNull();
    expect(parseWorldUpdate({})).toBeNull();
    expect(parseWorldUpdate({ season: 'unknown' })).toBeNull();
    expect(parseWorldUpdate({ dayPhase: 'unknown' })).toBeNull();
    expect(parseWorldUpdate({ intensity: 'extreme' })).toBeNull();

    expect(parseWorldUpdate({ season: 'auto' })).toEqual({ season: 'auto' });
    expect(parseWorldUpdate({ dayPhase: 'night' })).toEqual({ dayPhase: 'night' });
    expect(parseWorldUpdate({ intensity: 'full' })).toEqual({ intensity: 'full' });
    expect(parseWorldUpdate({ season: 'autumn', dayPhase: 'sunset', intensity: 'full' })).toEqual({
      season: 'autumn',
      dayPhase: 'sunset',
      intensity: 'full',
    });
  });
});

describe('shared/world calendar season and daylight schedule', () => {
  it('maps months to the 4 calendar seasons', () => {
    expect(getCalendarSeason(localDate(12, 15))).toBe('winter');
    expect(getCalendarSeason(localDate(1, 10))).toBe('winter');
    expect(getCalendarSeason(localDate(2, 28))).toBe('winter');
    expect(getCalendarSeason(localDate(3, 1))).toBe('spring');
    expect(getCalendarSeason(localDate(5, 31))).toBe('spring');
    expect(getCalendarSeason(localDate(6, 1))).toBe('summer');
    expect(getCalendarSeason(localDate(8, 20))).toBe('summer');
    expect(getCalendarSeason(localDate(9, 1))).toBe('autumn');
    expect(getCalendarSeason(localDate(11, 30))).toBe('autumn');
  });

  it('resolves season mode', () => {
    expect(resolveWorldSeason('off', localDate(1, 15))).toBeNull();
    expect(resolveWorldSeason('auto', localDate(7, 15))).toBe('summer');
    expect(resolveWorldSeason('autumn', localDate(1, 15))).toBe('autumn');
  });

  it('resolves exact day phases outside transition windows across seasons', () => {
    // Winter: 07:30 / 11:00 / 15:30 / 17:00
    expect(resolveDaylight('winter', 'auto', localDate(1, 15, 3, 0)).phase).toBe('night');
    expect(resolveDaylight('winter', 'auto', localDate(1, 15, 9, 0)).phase).toBe('morning');
    expect(resolveDaylight('winter', 'auto', localDate(1, 15, 13, 0)).phase).toBe('day');
    expect(resolveDaylight('winter', 'auto', localDate(1, 15, 16, 15)).phase).toBe('sunset');
    expect(resolveDaylight('winter', 'auto', localDate(1, 15, 20, 0)).phase).toBe('night');

    // Summer: 05:30 / 11:00 / 19:30 / 21:30
    expect(resolveDaylight('summer', 'auto', localDate(7, 15, 6, 30)).phase).toBe('morning');
    expect(resolveDaylight('summer', 'auto', localDate(7, 15, 18, 0)).phase).toBe('day');
    expect(resolveDaylight('summer', 'auto', localDate(7, 15, 20, 30)).phase).toBe('sunset');
    expect(resolveDaylight('summer', 'auto', localDate(7, 15, 23, 0)).phase).toBe('night');
  });

  it('smoothly blends weights across phase boundaries', () => {
    // Winter sunset starts at 15:30; half-window is 12m (15:18..15:42)
    const beforeMid = resolveDaylight('winter', 'auto', localDate(1, 15, 15, 24));
    expect(beforeMid.phase).toBe('day');
    expect(beforeMid.weights.day).toBeGreaterThan(0.5);
    expect(beforeMid.weights.sunset).toBeGreaterThan(0);
    expect(beforeMid.weights.day + beforeMid.weights.sunset).toBeCloseTo(1, 6);

    const exactBoundary = resolveDaylight('winter', 'auto', localDate(1, 15, 15, 30));
    expect(exactBoundary.phase).toBe('sunset');
    expect(exactBoundary.weights.day).toBeCloseTo(0.5, 5);
    expect(exactBoundary.weights.sunset).toBeCloseTo(0.5, 5);

    const afterMid = resolveDaylight('winter', 'auto', localDate(1, 15, 15, 36));
    expect(afterMid.phase).toBe('sunset');
    expect(afterMid.weights.sunset).toBeGreaterThan(0.5);

    expect(PHASE_TRANSITION_HALF_MIN).toBe(12);
    expect(DAY_SCHEDULES.winter.day).toBe(11 * 60);
  });

  it('respects manual dayPhase override and resolveWorld', () => {
    expect(resolveDaylight('summer', 'night', localDate(7, 15, 13, 0))).toEqual({
      phase: 'night',
      weights: pureDayWeights('night'),
    });

    expect(resolveWorld(defaultWorldSettings(), localDate(1, 15, 20, 0))).toBeNull();
    const resolved = resolveWorld(
      { season: 'auto', dayPhase: 'sunset', intensity: 'full' },
      localDate(10, 10, 12, 0),
    );
    expect(resolved).toEqual({
      season: 'autumn',
      intensity: 'full',
      phase: 'sunset',
      weights: pureDayWeights('sunset'),
    });
  });

  it('computes campfire level, night factor, and formatted schedule minutes', () => {
    const summerDay = getCampfireLevel('summer', pureDayWeights('day'));
    const summerNight = getCampfireLevel('summer', pureDayWeights('night'));
    const winterDay = getCampfireLevel('winter', pureDayWeights('day'));

    expect(summerDay).toBeLessThan(0.25);
    expect(winterDay).toBeGreaterThan(summerDay);
    expect(summerNight).toBe(1);

    expect(getNightFactor(pureDayWeights('day'))).toBe(0);
    expect(getNightFactor(pureDayWeights('sunset'))).toBeGreaterThan(0.3);
    expect(getNightFactor(pureDayWeights('night'))).toBe(1);

    expect(formatScheduleMinutes(7 * 60 + 30)).toBe('07:30');
    expect(formatScheduleMinutes(11 * 60)).toBe('11:00');
  });
});
