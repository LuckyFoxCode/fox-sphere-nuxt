import { describe, expect, it } from 'vitest';
import {
  TASK_ID_MAX,
  TASK_ITEMS_MAX,
  TASK_TITLE_MAX,
  addTaskItem,
  clearDoneTasks,
  completeTaskByIndexOrNext,
  isTaskOrNull,
  isTaskPayload,
  moveTaskItem,
  parseDoneArgs,
  parseTaskArgs,
  parseTaskJson,
  parseTaskRequest,
  removeTaskItem,
  summarizeTasks,
  toggleTaskItem,
  type FocusTaskList,
} from '../../shared/task';

const sampleList: FocusTaskList = {
  items: [
    { id: 'a1', title: 'Fox Glass framing', done: true },
    { id: 'b2', title: 'Build checklist', done: false },
    { id: 'c3', title: 'Test in OBS', done: false },
  ],
  updatedAt: 1_700_000_000_000,
};

describe('isTaskPayload / isTaskOrNull / parseTaskJson', () => {
  it('accepts valid checklist payloads and null', () => {
    expect(isTaskPayload(sampleList)).toBe(true);
    expect(isTaskOrNull(null)).toBe(true);
    expect(isTaskOrNull(sampleList)).toBe(true);
    expect(parseTaskJson(JSON.stringify(sampleList))).toEqual(sampleList);
  });

  it('rejects malformed, empty, duplicate-id and oversized payloads', () => {
    for (const junk of [null, undefined, 42, 'task', true, []]) {
      expect(isTaskPayload(junk)).toBe(false);
    }
    expect(isTaskOrNull(undefined)).toBe(false);
    expect(isTaskPayload({ items: [], updatedAt: 1 })).toBe(false);
    expect(isTaskPayload({ items: [{ id: 'a', title: 'x', done: false }, { id: 'a', title: 'y', done: false }], updatedAt: 1 })).toBe(false);
    expect(isTaskPayload({ items: [{ id: '', title: 'x', done: false }], updatedAt: 1 })).toBe(false);
    expect(isTaskPayload({ items: [{ id: 'x'.repeat(TASK_ID_MAX + 1), title: 'x', done: false }], updatedAt: 1 })).toBe(false);
    expect(isTaskPayload({ items: [{ id: 'a', title: '   ', done: false }], updatedAt: 1 })).toBe(false);
    expect(isTaskPayload({ items: [{ id: 'a', title: 'x'.repeat(TASK_TITLE_MAX + 1), done: false }], updatedAt: 1 })).toBe(false);
    expect(isTaskPayload({ items: [{ id: 'a', title: 'x', done: 'yes' }], updatedAt: 1 })).toBe(false);
    expect(isTaskPayload({ items: sampleList.items, updatedAt: -1 })).toBe(false);

    const tooMany = Array.from({ length: TASK_ITEMS_MAX + 1 }, (_, idx) => ({
      id: `i${idx}`,
      title: `Task ${idx}`,
      done: false,
    }));
    expect(isTaskPayload({ items: tooMany, updatedAt: 1 })).toBe(false);

    expect(parseTaskJson(null)).toBeNull();
    expect(parseTaskJson(undefined)).toBeNull();
    expect(parseTaskJson('')).toBeNull();
    expect(parseTaskJson('{broken')).toBeNull();
    expect(parseTaskJson(JSON.stringify({ title: 'legacy single task' }))).toBeNull();
  });
});

describe('summarizeTasks', () => {
  it('handles empty, in-progress and all-done lists', () => {
    expect(summarizeTasks(null)).toEqual({
      total: 0,
      done: 0,
      percent: 0,
      allDone: false,
      active: null,
      activeIndex: -1,
    });
    expect(summarizeTasks(sampleList)).toEqual({
      total: 3,
      done: 1,
      percent: 33,
      allDone: false,
      active: sampleList.items[1],
      activeIndex: 1,
    });
    const allDone: FocusTaskList = {
      items: [{ id: 'a', title: 'One', done: true }],
      updatedAt: 10,
    };
    expect(summarizeTasks(allDone)).toEqual({
      total: 1,
      done: 1,
      percent: 100,
      allDone: true,
      active: null,
      activeIndex: -1,
    });
  });
});

describe('checklist mutations', () => {
  it('adds items and respects empty title / max limit', () => {
    expect(addTaskItem(null, '   ', 'id1', 10)).toEqual({ ok: false, reason: 'empty' });
    const first = addTaskItem(null, '  First   task  ', 'id1', 10);
    expect(first).toEqual({
      ok: true,
      next: { items: [{ id: 'id1', title: 'First task', done: false }], updatedAt: 10 },
      item: { id: 'id1', title: 'First task', done: false },
    });

    const full: FocusTaskList = {
      items: Array.from({ length: TASK_ITEMS_MAX }, (_, idx) => ({
        id: `id${idx}`,
        title: `Task ${idx}`,
        done: false,
      })),
      updatedAt: 10,
    };
    expect(addTaskItem(full, 'Overflow', 'idx', 11)).toEqual({ ok: false, reason: 'full' });
  });

  it('toggles, removes, moves and clears done tasks', () => {
    expect(toggleTaskItem(null, 'a1', true, 1)).toBeNull();
    expect(toggleTaskItem(sampleList, 'nope', true, 1)).toBeNull();
    expect(toggleTaskItem(sampleList, 'b2', true, 20)?.items[1]).toEqual({
      id: 'b2',
      title: 'Build checklist',
      done: true,
    });

    expect(removeTaskItem(null, 'a1', 1)).toEqual({ found: false, next: null });
    expect(removeTaskItem(sampleList, 'nope', 1)).toEqual({ found: false, next: sampleList });
    const removed = removeTaskItem(sampleList, 'a1', 30);
    expect(removed.found).toBe(true);
    expect(removed.next?.items.map((item) => item.id)).toEqual(['b2', 'c3']);
    expect(removeTaskItem({ items: [{ id: 'only', title: 'Solo', done: false }], updatedAt: 1 }, 'only', 2)).toEqual({
      found: true,
      next: null,
    });

    expect(moveTaskItem(null, 'a1', 'up', 1)).toBeNull();
    expect(moveTaskItem(sampleList, 'nope', 'up', 1)).toBeNull();
    expect(moveTaskItem(sampleList, 'a1', 'up', 1)).toBeNull();
    expect(moveTaskItem(sampleList, 'c3', 'down', 1)).toBeNull();
    expect(moveTaskItem(sampleList, 'b2', 'up', 40)?.items.map((item) => item.id)).toEqual(['b2', 'a1', 'c3']);
    expect(moveTaskItem(sampleList, 'b2', 'down', 41)?.items.map((item) => item.id)).toEqual(['a1', 'c3', 'b2']);

    expect(clearDoneTasks(null, 1)).toBeNull();
    expect(clearDoneTasks(sampleList, 50)?.items.map((item) => item.id)).toEqual(['b2', 'c3']);
    expect(clearDoneTasks({ items: [{ id: 'x', title: 'Done', done: true }], updatedAt: 1 }, 51)).toBeNull();
  });

  it('completes next active item or specific 1-based index', () => {
    expect(completeTaskByIndexOrNext(null, null, 1)).toEqual({ ok: false, reason: 'empty' });
    const nextRes = completeTaskByIndexOrNext(sampleList, null, 60);
    expect(nextRes.ok).toBe(true);
    if (nextRes.ok) {
      expect(nextRes.index).toBe(1);
      expect(nextRes.item.done).toBe(true);
      expect(nextRes.next.items[1]?.done).toBe(true);
    }

    const byIdx = completeTaskByIndexOrNext(sampleList, 3, 61);
    expect(byIdx.ok).toBe(true);
    if (byIdx.ok) {
      expect(byIdx.item.id).toBe('c3');
      expect(byIdx.next.items[2]?.done).toBe(true);
    }

    expect(completeTaskByIndexOrNext(sampleList, 4, 62)).toEqual({ ok: false, reason: 'notFound' });
    expect(
      completeTaskByIndexOrNext({ items: [{ id: 'x', title: 'Done', done: true }], updatedAt: 1 }, null, 63),
    ).toEqual({ ok: false, reason: 'alreadyDone' });
  });
});

describe('command arg parsers', () => {
  it('parses !settask args', () => {
    expect(parseTaskArgs([])).toEqual({ kind: 'invalid' });
    expect(parseTaskArgs(['   '])).toEqual({ kind: 'invalid' });
    expect(parseTaskArgs(['clear'])).toEqual({ kind: 'clear' });
    expect(parseTaskArgs(['OFF'])).toEqual({ kind: 'clear' });
    expect(parseTaskArgs(['сброс'])).toEqual({ kind: 'clear' });
    expect(parseTaskArgs(['Fix', 'auth', 'flow'])).toEqual({ kind: 'add', title: 'Fix auth flow' });
  });

  it('parses !done args', () => {
    expect(parseDoneArgs([])).toEqual({ kind: 'next' });
    expect(parseDoneArgs(['1'])).toEqual({ kind: 'index', index: 1 });
    expect(parseDoneArgs([String(TASK_ITEMS_MAX)])).toEqual({ kind: 'index', index: TASK_ITEMS_MAX });
    for (const bad of [['0'], [String(TASK_ITEMS_MAX + 1)], ['abc'], ['1', '2']]) {
      expect(parseDoneArgs(bad)).toEqual({ kind: 'invalid' });
    }
  });
});

describe('parseTaskRequest', () => {
  it('accepts valid checklist admin requests', () => {
    expect(parseTaskRequest({ action: 'clear' })).toEqual({ action: 'clear' });
    expect(parseTaskRequest({ action: 'clearDone' })).toEqual({ action: 'clearDone' });
    expect(parseTaskRequest({ action: 'add', title: '  Write tests  ' })).toEqual({
      action: 'add',
      title: 'Write tests',
    });
    expect(parseTaskRequest({ action: 'toggle', id: 'a1', done: true })).toEqual({
      action: 'toggle',
      id: 'a1',
      done: true,
    });
    expect(parseTaskRequest({ action: 'remove', id: 'a1' })).toEqual({ action: 'remove', id: 'a1' });
    expect(parseTaskRequest({ action: 'move', id: 'a1', direction: 'up' })).toEqual({
      action: 'move',
      id: 'a1',
      direction: 'up',
    });
    expect(parseTaskRequest({ action: 'move', id: 'a1', direction: 'down' })).toEqual({
      action: 'move',
      id: 'a1',
      direction: 'down',
    });
  });

  it('rejects invalid requests', () => {
    for (const bad of [
      null,
      'clear',
      {},
      { action: 'boom' },
      { action: 'add', title: '   ' },
      { action: 'add', title: 7 },
      { action: 'toggle', id: '', done: true },
      { action: 'toggle', id: 'a1', done: 'yes' },
      { action: 'remove', id: '' },
      { action: 'move', id: 'a1', direction: 'left' },
    ]) {
      expect(parseTaskRequest(bad)).toBeNull();
    }
  });
});
