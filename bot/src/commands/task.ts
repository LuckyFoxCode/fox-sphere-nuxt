// !task (все зрители), !settask (мод/стример), !done (мод/стример): чеклист задач Focus / Task Checklist.
import { codeCommand } from '../../../shared/commands';
import { TASK_ITEMS_MAX, parseDoneArgs, parseTaskArgs, summarizeTasks } from '../../../shared/task';
import { messages } from '../core/language';
import { addFocusTask, clearFocusTask, completeFocusTask, getFocusTask } from '../stream/focusTask';
import type { CommandRegistry } from './registry';

const TASK_COOLDOWN_MS = 5_000;

export const registerTaskCommands = (registry: CommandRegistry, prefix: string): void => {
  registry.register({
    ...codeCommand('task'),
    cooldownMs: TASK_COOLDOWN_MS,
    cooldownScope: 'user',
    run: async ({ displayName, reply }) => {
      const t = messages();
      const summary = summarizeTasks(await getFocusTask());
      if (summary.total === 0) {
        await reply(t.task.empty(displayName, prefix));
        return;
      }
      if (summary.allDone || !summary.active) {
        await reply(t.task.allDone(displayName, summary.done, summary.total));
        return;
      }
      await reply(t.task.current(displayName, summary.active.title, summary.done, summary.total));
    },
  });

  registry.register({
    ...codeCommand('settask'),
    cooldownMs: TASK_COOLDOWN_MS,
    cooldownScope: 'global',
    run: async ({ displayName, roles, args, reply, releaseCooldown }) => {
      const t = messages();
      if (!roles.isBroadcaster && !roles.isMod) {
        releaseCooldown();
        await reply(t.denied(displayName));
        return;
      }

      const parsed = parseTaskArgs(args);
      if (parsed.kind === 'invalid') {
        releaseCooldown();
        await reply(t.task.usage(displayName, prefix));
        return;
      }
      if (parsed.kind === 'clear') {
        await clearFocusTask();
        await reply(t.task.cleared(displayName));
        return;
      }

      const result = await addFocusTask(parsed.title);
      if (!result.ok) {
        releaseCooldown();
        await reply(
          result.reason === 'full'
            ? t.task.full(displayName, TASK_ITEMS_MAX, prefix)
            : t.task.usage(displayName, prefix),
        );
        return;
      }
      await reply(t.task.added(displayName, result.item.title, result.list.items.length, TASK_ITEMS_MAX));
    },
  });

  registry.register({
    ...codeCommand('done'),
    cooldownMs: TASK_COOLDOWN_MS,
    cooldownScope: 'global',
    run: async ({ displayName, roles, args, reply, releaseCooldown }) => {
      const t = messages();
      if (!roles.isBroadcaster && !roles.isMod) {
        releaseCooldown();
        await reply(t.denied(displayName));
        return;
      }

      const parsed = parseDoneArgs(args);
      if (parsed.kind === 'invalid') {
        releaseCooldown();
        await reply(t.task.notFound(displayName, Number(args[0]) || 0, TASK_ITEMS_MAX));
        return;
      }

      const current = await getFocusTask();
      const result = await completeFocusTask(parsed.kind === 'index' ? parsed.index : null);
      if (!result.ok) {
        releaseCooldown();
        if (result.reason === 'empty') {
          await reply(t.task.empty(displayName, prefix));
        } else if (result.reason === 'alreadyDone') {
          await reply(t.task.alreadyAllDone(displayName));
        } else {
          await reply(t.task.notFound(displayName, parsed.kind === 'index' ? parsed.index : 0, current?.items.length ?? 0));
        }
        return;
      }
      const summary = summarizeTasks(result.list);
      await reply(t.task.completed(displayName, result.item.title, summary.done, summary.total));
    },
  });
};
