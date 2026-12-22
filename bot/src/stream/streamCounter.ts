// Счётчик эфира (Stream Counter, widget:counter): хранится JSON-строкой в SystemState.streamCounter,
// чтобы переживать перезагрузку сцены OBS и рестарт бота.
import {
  parseCounterJson,
  resetCounter,
  setCounter,
  stepCounter,
  type CounterPayload,
  type StreamCounter,
} from '../../../shared/counter';
import { prisma } from '../core/db';
import { emitEvent } from '../core/socket';

const STATE_ID = 1;

export const getStreamCounter = async (): Promise<CounterPayload> => {
  const row = await prisma.systemState.findUnique({
    where: { id: STATE_ID },
    select: { streamCounter: true },
  });
  return parseCounterJson(row?.streamCounter);
};

// Запись до события: «обновлено» значит «сохранено и разослано»
const writeCounter = async (counter: CounterPayload): Promise<CounterPayload> => {
  const streamCounter = counter ? JSON.stringify(counter) : null;
  await prisma.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, streamCounter },
    update: { streamCounter },
  });
  emitEvent('stream:counter', counter);
  return counter;
};

export const setStreamCounter = async (
  patch: { label?: string; value?: number },
): Promise<{ ok: true; counter: StreamCounter } | { ok: false; reason: 'emptyLabel' }> => {
  const current = await getStreamCounter();
  const result = setCounter(current, patch, Date.now());
  if (!result.ok) return result;
  await writeCounter(result.next);
  return { ok: true, counter: result.next };
};

export const stepStreamCounter = async (delta: number): Promise<StreamCounter> => {
  const current = await getStreamCounter();
  const next = stepCounter(current, delta, Date.now());
  await writeCounter(next);
  return next;
};

export const resetStreamCounter = async (): Promise<CounterPayload> => {
  const current = await getStreamCounter();
  const next = resetCounter(current, Date.now());
  if (!next) return null;
  return writeCounter(next);
};

export const clearStreamCounter = async (): Promise<void> => {
  await writeCounter(null);
};
