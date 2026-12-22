// Stream Counter (widget:counter): shared types, validation, parsing and pure helpers.
// Stored as JSON in SystemState.streamCounter to survive OBS reloads and bot restarts.

export const COUNTER_LABEL_MAX = 32;
export const COUNTER_MIN = 0;
export const COUNTER_MAX = 999_999;
export const COUNTER_DEFAULT_LABEL = 'Counter';

export type StreamCounter = {
  label: string;
  value: number;
  updatedAt: number;
};

export type CounterPayload = StreamCounter | null;

export type CounterRequest =
  | { action: 'set'; label?: string; value?: number }
  | { action: 'step'; delta: number }
  | { action: 'reset' }
  | { action: 'clear' };

export type ParsedCountArgs =
  | { kind: 'show' }
  | { kind: 'set'; value: number }
  | { kind: 'label'; label: string }
  | { kind: 'setBoth'; value: number; label: string }
  | { kind: 'reset' }
  | { kind: 'clear' }
  | { kind: 'invalid' };

export type ParsedStepArgs =
  | { kind: 'step'; amount: number }
  | { kind: 'invalid' };

const CLEAR_WORDS = new Set(['clear', 'off', 'hide', 'none', 'стоп', 'скрыть', 'убрать']);
const RESET_WORDS = new Set(['reset', 'сброс', 'скинути']);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

export const cleanCounterLabel = (raw: string): string =>
  raw.replace(/\s+/g, ' ').trim().slice(0, COUNTER_LABEL_MAX);

export const clampCounterValue = (value: number): number =>
  Math.min(COUNTER_MAX, Math.max(COUNTER_MIN, Math.trunc(value)));

export const isCounterPayload = (value: unknown): value is StreamCounter =>
  isRecord(value) &&
  typeof value.label === 'string' &&
  value.label.trim().length > 0 &&
  value.label.length <= COUNTER_LABEL_MAX &&
  isInt(value.value, COUNTER_MIN, COUNTER_MAX) &&
  isInt(value.updatedAt, 0, Number.MAX_SAFE_INTEGER);

export const isCounterOrNull = (value: unknown): value is CounterPayload =>
  value === null || isCounterPayload(value);

export const parseCounterJson = (json: string | null | undefined): CounterPayload => {
  if (!json) return null;
  try {
    const parsed: unknown = JSON.parse(json);
    return isCounterPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const stepCounter = (current: CounterPayload, delta: number, now: number): StreamCounter => ({
  label: current?.label ?? COUNTER_DEFAULT_LABEL,
  value: clampCounterValue((current?.value ?? 0) + delta),
  updatedAt: now,
});

export const setCounter = (
  current: CounterPayload,
  patch: { label?: string; value?: number },
  now: number,
): { ok: true; next: StreamCounter } | { ok: false; reason: 'emptyLabel' } => {
  const nextLabel = patch.label !== undefined ? cleanCounterLabel(patch.label) : (current?.label ?? COUNTER_DEFAULT_LABEL);
  if (!nextLabel) return { ok: false, reason: 'emptyLabel' };
  const nextValue = patch.value !== undefined ? clampCounterValue(patch.value) : (current?.value ?? 0);
  return {
    ok: true,
    next: { label: nextLabel, value: nextValue, updatedAt: now },
  };
};

export const resetCounter = (current: CounterPayload, now: number): CounterPayload =>
  current ? { ...current, value: 0, updatedAt: now } : null;

const parseNonNegativeInt = (raw: string): number | null => {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isInteger(num) && num >= COUNTER_MIN && num <= COUNTER_MAX ? num : null;
};

export const parseCountArgs = (args: readonly string[]): ParsedCountArgs => {
  if (args.length === 0) return { kind: 'show' };
  if (args.length === 1) {
    const single = args[0]!.trim();
    const lower = single.toLowerCase();
    if (CLEAR_WORDS.has(lower)) return { kind: 'clear' };
    if (RESET_WORDS.has(lower)) return { kind: 'reset' };
    const value = parseNonNegativeInt(single);
    if (value !== null) return { kind: 'set', value };
    if (/^\d+$/.test(single)) return { kind: 'invalid' };
    const label = cleanCounterLabel(single);
    return label ? { kind: 'label', label } : { kind: 'invalid' };
  }

  const firstRaw = args[0]!.trim();
  if (/^\d+$/.test(firstRaw)) {
    const value = parseNonNegativeInt(firstRaw);
    if (value === null) return { kind: 'invalid' };
    const label = cleanCounterLabel(args.slice(1).join(' '));
    return label ? { kind: 'setBoth', value, label } : { kind: 'set', value };
  }

  const label = cleanCounterLabel(args.join(' '));
  return label ? { kind: 'label', label } : { kind: 'invalid' };
};

export const parseStepArgs = (args: readonly string[], sign: 1 | -1): ParsedStepArgs => {
  if (args.length === 0) return { kind: 'step', amount: sign };
  if (args.length !== 1) return { kind: 'invalid' };
  const raw = args[0]!.trim();
  const parsed = parseNonNegativeInt(raw);
  if (parsed === null || parsed < 1) return { kind: 'invalid' };
  return { kind: 'step', amount: sign * parsed };
};

export const parseCounterRequest = (value: unknown): CounterRequest | null => {
  if (!isRecord(value)) return null;
  const { action, label, value: nextValue, delta } = value;
  if (action === 'reset' || action === 'clear') return { action };
  if (action === 'step') {
    if (typeof delta !== 'number' || !Number.isInteger(delta) || delta === 0 || Math.abs(delta) > COUNTER_MAX) {
      return null;
    }
    return { action, delta };
  }
  if (action === 'set') {
    if (label === undefined && nextValue === undefined) return null;
    const out: { action: 'set'; label?: string; value?: number } = { action };
    if (label !== undefined) {
      if (typeof label !== 'string') return null;
      const cleaned = cleanCounterLabel(label);
      if (!cleaned) return null;
      out.label = cleaned;
    }
    if (nextValue !== undefined) {
      if (!isInt(nextValue, COUNTER_MIN, COUNTER_MAX)) return null;
      out.value = nextValue;
    }
    return out;
  }
  return null;
};
