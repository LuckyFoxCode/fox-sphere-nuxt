// Список задач эфира (Focus / Task Checklist, widget:task): хранится JSON-строкой в SystemState.focusTask,
// чтобы переживать перезагрузку сцены OBS и рестарт бота.
import { randomBytes } from 'node:crypto';
import {
  addTaskItem,
  clearDoneTasks,
  completeTaskByIndexOrNext,
  moveTaskItem,
  parseTaskJson,
  removeTaskItem,
  toggleTaskItem,
  type FocusTaskItem,
  type FocusTaskList,
  type TaskPayload,
} from '../../../shared/task';
import { prisma } from '../core/db';
import { emitEvent } from '../core/socket';

const STATE_ID = 1;
const makeTaskId = (): string => randomBytes(6).toString('hex');

export const getFocusTask = async (): Promise<TaskPayload> => {
  const row = await prisma.systemState.findUnique({
    where: { id: STATE_ID },
    select: { focusTask: true },
  });
  return parseTaskJson(row?.focusTask);
};

// Запись до события: «обновлено» значит «сохранено и разослано»
const writeTask = async (task: TaskPayload): Promise<TaskPayload> => {
  const focusTask = task ? JSON.stringify(task) : null;
  await prisma.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, focusTask },
    update: { focusTask },
  });
  emitEvent('stream:task', task);
  return task;
};

export const addFocusTask = async (
  title: string,
): Promise<{ ok: true; list: FocusTaskList; item: FocusTaskItem } | { ok: false; reason: 'empty' | 'full' }> => {
  const current = await getFocusTask();
  const result = addTaskItem(current, title, makeTaskId(), Date.now());
  if (!result.ok) return result;
  await writeTask(result.next);
  return { ok: true, list: result.next, item: result.item };
};

export const toggleFocusTask = async (id: string, done: boolean): Promise<FocusTaskList | null> => {
  const current = await getFocusTask();
  const next = toggleTaskItem(current, id, done, Date.now());
  if (!next) return null;
  await writeTask(next);
  return next;
};

export const removeFocusTask = async (id: string): Promise<boolean> => {
  const current = await getFocusTask();
  const result = removeTaskItem(current, id, Date.now());
  if (!result.found) return false;
  await writeTask(result.next);
  return true;
};

export const moveFocusTask = async (id: string, direction: 'up' | 'down'): Promise<FocusTaskList | null> => {
  const current = await getFocusTask();
  const next = moveTaskItem(current, id, direction, Date.now());
  if (!next) return null;
  await writeTask(next);
  return next;
};

export const clearDoneFocusTasks = async (): Promise<void> => {
  const current = await getFocusTask();
  const next = clearDoneTasks(current, Date.now());
  await writeTask(next);
};

export const clearFocusTask = async (): Promise<void> => {
  await writeTask(null);
};

export const completeFocusTask = async (
  index1Based: number | null,
): Promise<
  | { ok: true; list: FocusTaskList; item: FocusTaskItem }
  | { ok: false; reason: 'empty' | 'notFound' | 'alreadyDone' }
> => {
  const current = await getFocusTask();
  const result = completeTaskByIndexOrNext(current, index1Based, Date.now());
  if (!result.ok) return result;
  await writeTask(result.next);
  return { ok: true, list: result.next, item: result.item };
};
