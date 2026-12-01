import { describe, expect, it } from 'vitest';
import {
  SEASONS,
  defaultSeasons,
  isInSeasonWindow,
  isSeasonId,
  isSeasonIntensity,
  isSeasonMode,
  parseSeasonUpdate,
  parseSeasonsJson,
  resolveSeason,
  toSeasons,
  type SeasonInfo,
} from '../../shared/seasons';

const christmas = SEASONS[0] as SeasonInfo;

describe('сезоны: окно дат', () => {
  it('окно через Новый год: обе границы входят', () => {
    expect(isInSeasonWindow(christmas, new Date(2026, 11, 1))).toBe(true);
    expect(isInSeasonWindow(christmas, new Date(2026, 11, 31))).toBe(true);
    expect(isInSeasonWindow(christmas, new Date(2027, 0, 1))).toBe(true);
    expect(isInSeasonWindow(christmas, new Date(2027, 0, 10))).toBe(true);
  });

  it('вне окна: за день до начала и за день после конца', () => {
    expect(isInSeasonWindow(christmas, new Date(2026, 10, 30))).toBe(false);
    expect(isInSeasonWindow(christmas, new Date(2027, 0, 11))).toBe(false);
    expect(isInSeasonWindow(christmas, new Date(2026, 6, 1))).toBe(false);
  });

  it('обычное окно внутри года', () => {
    const summer: SeasonInfo = { ...christmas, from: { month: 6, day: 1 }, to: { month: 8, day: 31 } };
    expect(isInSeasonWindow(summer, new Date(2026, 6, 15))).toBe(true);
    expect(isInSeasonWindow(summer, new Date(2026, 8, 1))).toBe(false);
  });
});

describe('сезоны: режимы', () => {
  const inWindow = new Date(2026, 11, 20);
  const outside = new Date(2026, 5, 20);

  it('off никогда не показывает, on показывает всегда', () => {
    expect(resolveSeason(christmas, { mode: 'off', intensity: 'full' }, inWindow)).toBeNull();
    expect(resolveSeason(christmas, { mode: 'on', intensity: 'full' }, outside)).toBe('full');
  });

  it('auto показывает только в окне дат', () => {
    expect(resolveSeason(christmas, { mode: 'auto', intensity: 'light' }, inWindow)).toBe('light');
    expect(resolveSeason(christmas, { mode: 'auto', intensity: 'light' }, outside)).toBeNull();
  });
});

describe('сезоны: разбор данных', () => {
  it('умолчание: всё выключено, интенсивность лёгкая', () => {
    const off = { mode: 'off', intensity: 'light' };
    expect(defaultSeasons()).toEqual({ christmas: off, valentine: off, affiliate: off, birthday: off });
  });

  it('проверки значений', () => {
    expect(isSeasonId('christmas')).toBe(true);
    expect(isSeasonId('easter')).toBe(false);
    expect(isSeasonMode('auto')).toBe(true);
    expect(isSeasonMode('maybe')).toBe(false);
    expect(isSeasonIntensity('full')).toBe(true);
    expect(isSeasonIntensity('heavy')).toBe(false);
  });

  it('toSeasons: берёт верное, отбрасывает неверное и лишнее', () => {
    expect(toSeasons({ christmas: { mode: 'on', intensity: 'full' }, easter: { mode: 'on' } })).toEqual({
      ...defaultSeasons(),
      christmas: { mode: 'on', intensity: 'full' },
    });
    expect(toSeasons({ christmas: { mode: 'nope', intensity: 'full' } })).toEqual({
      ...defaultSeasons(),
      christmas: { mode: 'off', intensity: 'full' },
    });
    expect(toSeasons({ christmas: 5 })).toEqual(defaultSeasons());
    expect(toSeasons(null)).toEqual(defaultSeasons());
    expect(toSeasons('строка')).toEqual(defaultSeasons());
  });

  it('parseSeasonsJson: пусто и битый JSON дают умолчание', () => {
    expect(parseSeasonsJson(null)).toEqual(defaultSeasons());
    expect(parseSeasonsJson('')).toEqual(defaultSeasons());
    expect(parseSeasonsJson('{не json')).toEqual(defaultSeasons());
    expect(parseSeasonsJson('{"christmas":{"mode":"auto"}}').christmas.mode).toBe('auto');
  });

  it('parseSeasonUpdate: нужна известная тема и хотя бы одно изменение', () => {
    expect(parseSeasonUpdate({ id: 'christmas', mode: 'on' })).toEqual({ id: 'christmas', mode: 'on' });
    expect(parseSeasonUpdate({ id: 'christmas', intensity: 'full' })).toEqual({ id: 'christmas', intensity: 'full' });
    expect(parseSeasonUpdate({ id: 'christmas', mode: 'auto', intensity: 'light' })).toEqual({
      id: 'christmas',
      mode: 'auto',
      intensity: 'light',
    });
    expect(parseSeasonUpdate({ id: 'easter', mode: 'on' })).toBeNull();
    expect(parseSeasonUpdate({ id: 'christmas' })).toBeNull();
    expect(parseSeasonUpdate({ id: 'christmas', mode: 'bad' })).toBeNull();
    expect(parseSeasonUpdate({ id: 'christmas', intensity: 'bad' })).toBeNull();
    expect(parseSeasonUpdate(null)).toBeNull();
  });
});

describe('сезон «Валентин»', () => {
  const valentine = SEASONS.find((season) => season.id === 'valentine') as SeasonInfo;
  it('окно 7–15 февраля', () => {
    expect(isInSeasonWindow(valentine, new Date(2027, 1, 6))).toBe(false);
    expect(isInSeasonWindow(valentine, new Date(2027, 1, 7))).toBe(true);
    expect(isInSeasonWindow(valentine, new Date(2027, 1, 14))).toBe(true);
    expect(isInSeasonWindow(valentine, new Date(2027, 1, 15))).toBe(true);
    expect(isInSeasonWindow(valentine, new Date(2027, 1, 16))).toBe(false);
  });
});
