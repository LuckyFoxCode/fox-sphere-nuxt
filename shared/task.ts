// Focus / Task Checklist (widget:task): shared types, validation, parsing and pure list helpers.
// Stored as JSON in SystemState.focusTask (max TASK_ITEMS_MAX items to stay compact on OBS overlays).

export const TASK_TITLE_MAX = 80;
export const TASK_ITEMS_MAX = 5;
export const TASK_ID_MAX = 32;

export type FocusTaskItem = {
  id: string;
  title: string;
  done: boolean;
};

export type FocusTaskList = {
  items: FocusTaskItem[];
  updatedAt: number;
};

export type TaskPayload = FocusTaskList | null;

export type TaskSummary = {
  total: number;
  done: number;
  percent: number;
  allDone: boolean;
  active: FocusTaskItem | null;
  activeIndex: number;
};

export type TaskRequest =
  | { action: 'add'; title: string }
  | { action: 'toggle'; id: string; done: boolean }
  | { action: 'remove'; id: string }
  | { action: 'move'; id: string; direction: 'up' | 'down' }
  | { action: 'clearDone' }
  | { action: 'clear' };

export type ParsedTaskArgs =
  | { kind: 'clear' }
  | { kind: 'add'; title: string }
  | { kind: 'invalid' };

export type ParsedDoneArgs =
  | { kind: 'next' }
  | { kind: 'index'; index: number }
  | { kind: 'invalid' };

const CLEAR_WORDS = new Set(['clear', 'off', 'none', 'reset', 'стоп', 'сброс']);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

const cleanTitle = (raw: string): string =>
  raw.replace(/\s+/g, ' ').trim().slice(0, TASK_TITLE_MAX);

const isValidId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= TASK_ID_MAX;

const isTaskItem = (value: unknown): value is FocusTaskItem =>
  isRecord(value) &&
  isValidId(value.id) &&
  typeof value.title === 'string' &&
  value.title.trim().length > 0 &&
  value.title.length <= TASK_TITLE_MAX &&
  typeof value.done === 'boolean';

export const isTaskPayload = (value: unknown): value is FocusTaskList =>
  isRecord(value) &&
  Array.isArray(value.items) &&
  value.items.length >= 1 &&
  value.items.length <= TASK_ITEMS_MAX &&
  value.items.every(isTaskItem) &&
  new Set(value.items.map((item) => item.id)).size === value.items.length &&
  isInt(value.updatedAt, 0, Number.MAX_SAFE_INTEGER);

export const isTaskOrNull = (value: unknown): value is TaskPayload =>
  value === null || isTaskPayload(value);

export const parseTaskJson = (json: string | null | undefined): TaskPayload => {
  if (!json) return null;
  try {
    const parsed: unknown = JSON.parse(json);
    return isTaskPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const summarizeTasks = (list: TaskPayload): TaskSummary => {
  if (!list || list.items.length === 0) {
    return { total: 0, done: 0, percent: 0, allDone: false, active: null, activeIndex: -1 };
  }
  const total = list.items.length;
  const done = list.items.filter((item) => item.done).length;
  const activeIndex = list.items.findIndex((item) => !item.done);
  return {
    total,
    done,
    percent: Math.round((done / total) * 100),
    allDone: done === total,
    active: activeIndex === -1 ? null : list.items[activeIndex]!,
    activeIndex,
  };
};

export const addTaskItem = (
  list: TaskPayload,
  rawTitle: string,
  id: string,
  now: number,
): { ok: true; next: FocusTaskList; item: FocusTaskItem } | { ok: false; reason: 'empty' | 'full' } => {
  const title = cleanTitle(rawTitle);
  if (!title) return { ok: false, reason: 'empty' };
  const items = list?.items ?? [];
  if (items.length >= TASK_ITEMS_MAX) return { ok: false, reason: 'full' };
  const item: FocusTaskItem = { id, title, done: false };
  return { ok: true, next: { items: [...items, item], updatedAt: now }, item };
};

export const toggleTaskItem = (
  list: TaskPayload,
  id: string,
  done: boolean,
  now: number,
): FocusTaskList | null => {
  if (!list) return null;
  const exists = list.items.some((item) => item.id === id);
  if (!exists) return null;
  return {
    items: list.items.map((item) => (item.id === id ? { ...item, done } : item)),
    updatedAt: now,
  };
};

export const removeTaskItem = (
  list: TaskPayload,
  id: string,
  now: number,
): { found: boolean; next: TaskPayload } => {
  if (!list) return { found: false, next: null };
  const items = list.items.filter((item) => item.id !== id);
  if (items.length === list.items.length) return { found: false, next: list };
  return { found: true, next: items.length > 0 ? { items, updatedAt: now } : null };
};

export const moveTaskItem = (
  list: TaskPayload,
  id: string,
  direction: 'up' | 'down',
  now: number,
): FocusTaskList | null => {
  if (!list) return null;
  const index = list.items.findIndex((item) => item.id === id);
  if (index === -1) return null;
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= list.items.length) return null;
  const items = [...list.items];
  const current = items[index]!;
  items[index] = items[target]!;
  items[target] = current;
  return { items, updatedAt: now };
};

export const clearDoneTasks = (list: TaskPayload, now: number): TaskPayload => {
  if (!list) return null;
  const items = list.items.filter((item) => !item.done);
  return items.length > 0 ? { items, updatedAt: now } : null;
};

export const completeTaskByIndexOrNext = (
  list: TaskPayload,
  index1Based: number | null,
  now: number,
):
  | { ok: true; next: FocusTaskList; item: FocusTaskItem; index: number }
  | { ok: false; reason: 'empty' | 'notFound' | 'alreadyDone' } => {
  if (!list || list.items.length === 0) return { ok: false, reason: 'empty' };
  const index = index1Based === null ? list.items.findIndex((item) => !item.done) : index1Based - 1;
  if (index1Based === null && index === -1) return { ok: false, reason: 'alreadyDone' };
  if (index < 0 || index >= list.items.length) return { ok: false, reason: 'notFound' };
  const item = { ...list.items[index]!, done: true };
  const items = list.items.map((entry, idx) => (idx === index ? item : entry));
  return { ok: true, next: { items, updatedAt: now }, item, index };
};

export const parseTaskArgs = (args: readonly string[]): ParsedTaskArgs => {
  if (args.length === 0) return { kind: 'invalid' };
  if (args.length === 1 && CLEAR_WORDS.has(args[0]!.trim().toLowerCase())) {
    return { kind: 'clear' };
  }
  const title = cleanTitle(args.join(' '));
  return title ? { kind: 'add', title } : { kind: 'invalid' };
};

export const parseDoneArgs = (args: readonly string[]): ParsedDoneArgs => {
  if (args.length === 0) return { kind: 'next' };
  if (args.length !== 1) return { kind: 'invalid' };
  const raw = args[0]!.trim();
  if (!/^\d+$/.test(raw)) return { kind: 'invalid' };
  const index = Number(raw);
  if (!Number.isInteger(index) || index < 1 || index > TASK_ITEMS_MAX) return { kind: 'invalid' };
  return { kind: 'index', index };
};

export const parseTaskRequest = (value: unknown): TaskRequest | null => {
  if (!isRecord(value)) return null;
  const { action, title, id, done, direction } = value;
  if (action === 'clear' || action === 'clearDone') return { action };
  if (action === 'add') {
    if (typeof title !== 'string') return null;
    const cleaned = cleanTitle(title);
    return cleaned ? { action, title: cleaned } : null;
  }
  if (action === 'toggle') {
    return isValidId(id) && typeof done === 'boolean' ? { action, id, done } : null;
  }
  if (action === 'remove') {
    return isValidId(id) ? { action, id } : null;
  }
  if (action === 'move') {
    return isValidId(id) && (direction === 'up' || direction === 'down')
      ? { action, id, direction }
      : null;
  }
  return null;
};
