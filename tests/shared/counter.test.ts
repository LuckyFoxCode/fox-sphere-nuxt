import { describe, expect, it } from 'vitest';
import {
  COUNTER_DEFAULT_LABEL,
  COUNTER_LABEL_MAX,
  COUNTER_MAX,
  COUNTER_MIN,
  clampCounterValue,
  cleanCounterLabel,
  isCounterOrNull,
  isCounterPayload,
  parseCountArgs,
  parseCounterJson,
  parseCounterRequest,
  parseStepArgs,
  resetCounter,
  setCounter,
  stepCounter,
  type StreamCounter,
} from '../../shared/counter';

const sample: StreamCounter = {
  label: 'Bugs fixed',
  value: 7,
  updatedAt: 1_700_000_000_000,
};

describe('isCounterPayload / isCounterOrNull / parseCounterJson', () => {
  it('accepts valid payloads and null', () => {
    expect(isCounterPayload(sample)).toBe(true);
    expect(isCounterOrNull(null)).toBe(true);
    expect(isCounterOrNull(sample)).toBe(true);
    expect(parseCounterJson(JSON.stringify(sample))).toEqual(sample);
  });

  it('rejects malformed and out-of-range payloads', () => {
    for (const junk of [null, undefined, 42, 'counter', true, []]) {
      expect(isCounterPayload(junk)).toBe(false);
    }
    expect(isCounterOrNull(undefined)).toBe(false);
    expect(isCounterPayload({ label: '', value: 0, updatedAt: 1 })).toBe(false);
    expect(isCounterPayload({ label: '   ', value: 0, updatedAt: 1 })).toBe(false);
    expect(isCounterPayload({ label: 'x'.repeat(COUNTER_LABEL_MAX + 1), value: 0, updatedAt: 1 })).toBe(false);
    expect(isCounterPayload({ label: 'Deaths', value: COUNTER_MIN - 1, updatedAt: 1 })).toBe(false);
    expect(isCounterPayload({ label: 'Deaths', value: COUNTER_MAX + 1, updatedAt: 1 })).toBe(false);
    expect(isCounterPayload({ label: 'Deaths', value: 1.5, updatedAt: 1 })).toBe(false);
    expect(isCounterPayload({ label: 'Deaths', value: 1, updatedAt: -1 })).toBe(false);

    expect(parseCounterJson(null)).toBeNull();
    expect(parseCounterJson(undefined)).toBeNull();
    expect(parseCounterJson('')).toBeNull();
    expect(parseCounterJson('{broken')).toBeNull();
    expect(parseCounterJson(JSON.stringify({ label: 'Deaths' }))).toBeNull();
  });
});

describe('cleanCounterLabel / clampCounterValue', () => {
  it('normalizes whitespace and truncates labels', () => {
    expect(cleanCounterLabel('  Coffee   cups  ')).toBe('Coffee cups');
    expect(cleanCounterLabel('x'.repeat(COUNTER_LABEL_MAX + 10))).toHaveLength(COUNTER_LABEL_MAX);
  });

  it('clamps and truncates counter values', () => {
    expect(clampCounterValue(-5)).toBe(COUNTER_MIN);
    expect(clampCounterValue(12.9)).toBe(12);
    expect(clampCounterValue(COUNTER_MAX + 50)).toBe(COUNTER_MAX);
  });
});

describe('stepCounter / setCounter / resetCounter', () => {
  it('steps an existing or missing counter within bounds', () => {
    expect(stepCounter(null, 1, 100)).toEqual({
      label: COUNTER_DEFAULT_LABEL,
      value: 1,
      updatedAt: 100,
    });
    expect(stepCounter(null, -3, 100)).toEqual({
      label: COUNTER_DEFAULT_LABEL,
      value: 0,
      updatedAt: 100,
    });
    expect(stepCounter(sample, 3, 200)).toEqual({ label: 'Bugs fixed', value: 10, updatedAt: 200 });
    expect(stepCounter(sample, -10, 200)).toEqual({ label: 'Bugs fixed', value: 0, updatedAt: 200 });
    expect(stepCounter({ ...sample, value: COUNTER_MAX - 1 }, 10, 200)).toEqual({
      label: 'Bugs fixed',
      value: COUNTER_MAX,
      updatedAt: 200,
    });
  });

  it('sets label and/or value safely', () => {
    expect(setCounter(null, { label: '  Deaths  ' }, 10)).toEqual({
      ok: true,
      next: { label: 'Deaths', value: 0, updatedAt: 10 },
    });
    expect(setCounter(null, { value: 4 }, 10)).toEqual({
      ok: true,
      next: { label: COUNTER_DEFAULT_LABEL, value: 4, updatedAt: 10 },
    });
    expect(setCounter(sample, { label: 'Coffee' }, 20)).toEqual({
      ok: true,
      next: { label: 'Coffee', value: 7, updatedAt: 20 },
    });
    expect(setCounter(sample, { value: 42 }, 20)).toEqual({
      ok: true,
      next: { label: 'Bugs fixed', value: 42, updatedAt: 20 },
    });
    expect(setCounter(sample, { label: '   ' }, 20)).toEqual({ ok: false, reason: 'emptyLabel' });
  });

  it('resets existing counter to 0 and keeps null', () => {
    expect(resetCounter(null, 10)).toBeNull();
    expect(resetCounter(sample, 50)).toEqual({ label: 'Bugs fixed', value: 0, updatedAt: 50 });
  });
});

describe('parseCountArgs / parseStepArgs', () => {
  it('parses !count arguments', () => {
    expect(parseCountArgs([])).toEqual({ kind: 'show' });
    expect(parseCountArgs(['clear'])).toEqual({ kind: 'clear' });
    expect(parseCountArgs(['скрыть'])).toEqual({ kind: 'clear' });
    expect(parseCountArgs(['reset'])).toEqual({ kind: 'reset' });
    expect(parseCountArgs(['сброс'])).toEqual({ kind: 'reset' });
    expect(parseCountArgs(['0'])).toEqual({ kind: 'set', value: 0 });
    expect(parseCountArgs(['15'])).toEqual({ kind: 'set', value: 15 });
    expect(parseCountArgs(['99999999'])).toEqual({ kind: 'invalid' });
    expect(parseCountArgs(['Deaths'])).toEqual({ kind: 'label', label: 'Deaths' });
    expect(parseCountArgs(['Coffee', 'cups'])).toEqual({ kind: 'label', label: 'Coffee cups' });
    expect(parseCountArgs(['5', 'Coffee', 'cups'])).toEqual({ kind: 'setBoth', value: 5, label: 'Coffee cups' });
    expect(parseCountArgs(['5', '   '])).toEqual({ kind: 'set', value: 5 });
    expect(parseCountArgs(['99999999', 'Deaths'])).toEqual({ kind: 'invalid' });
    expect(parseCountArgs(['   '])).toEqual({ kind: 'invalid' });
    expect(parseCountArgs(['   ', '   '])).toEqual({ kind: 'invalid' });
  });

  it('parses !count+ and !count- arguments', () => {
    expect(parseStepArgs([], 1)).toEqual({ kind: 'step', amount: 1 });
    expect(parseStepArgs([], -1)).toEqual({ kind: 'step', amount: -1 });
    expect(parseStepArgs(['5'], 1)).toEqual({ kind: 'step', amount: 5 });
    expect(parseStepArgs(['3'], -1)).toEqual({ kind: 'step', amount: -3 });
    expect(parseStepArgs(['0'], 1)).toEqual({ kind: 'invalid' });
    expect(parseStepArgs(['-2'], 1)).toEqual({ kind: 'invalid' });
    expect(parseStepArgs(['abc'], 1)).toEqual({ kind: 'invalid' });
    expect(parseStepArgs(['1', '2'], 1)).toEqual({ kind: 'invalid' });
    expect(parseStepArgs(['99999999'], 1)).toEqual({ kind: 'invalid' });
  });
});

describe('parseCounterRequest', () => {
  it('validates internal API requests', () => {
    expect(parseCounterRequest({ action: 'reset' })).toEqual({ action: 'reset' });
    expect(parseCounterRequest({ action: 'clear' })).toEqual({ action: 'clear' });
    expect(parseCounterRequest({ action: 'step', delta: 1 })).toEqual({ action: 'step', delta: 1 });
    expect(parseCounterRequest({ action: 'step', delta: -5 })).toEqual({ action: 'step', delta: -5 });
    expect(parseCounterRequest({ action: 'set', label: '  Coffee  ' })).toEqual({ action: 'set', label: 'Coffee' });
    expect(parseCounterRequest({ action: 'set', value: 12 })).toEqual({ action: 'set', value: 12 });
    expect(parseCounterRequest({ action: 'set', label: 'Coffee', value: 3 })).toEqual({
      action: 'set',
      label: 'Coffee',
      value: 3,
    });
  });

  it('rejects invalid requests', () => {
    expect(parseCounterRequest(null)).toBeNull();
    expect(parseCounterRequest({ action: 'unknown' })).toBeNull();
    expect(parseCounterRequest({ action: 'step', delta: 0 })).toBeNull();
    expect(parseCounterRequest({ action: 'step', delta: 1.5 })).toBeNull();
    expect(parseCounterRequest({ action: 'step', delta: COUNTER_MAX + 1 })).toBeNull();
    expect(parseCounterRequest({ action: 'set' })).toBeNull();
    expect(parseCounterRequest({ action: 'set', label: 123 })).toBeNull();
    expect(parseCounterRequest({ action: 'set', label: '   ' })).toBeNull();
    expect(parseCounterRequest({ action: 'set', value: -1 })).toBeNull();
    expect(parseCounterRequest({ action: 'set', value: COUNTER_MAX + 1 })).toBeNull();
  });
});
