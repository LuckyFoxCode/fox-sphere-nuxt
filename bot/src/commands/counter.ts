// !count (зрители — просмотр, мод/стример — правка), !count+ / !count- (мод/стример): счётчик эфира.
import { codeCommand } from '../../../shared/commands';
import { parseCountArgs, parseStepArgs } from '../../../shared/counter';
import { messages } from '../core/language';
import {
  clearStreamCounter,
  getStreamCounter,
  resetStreamCounter,
  setStreamCounter,
  stepStreamCounter,
} from '../stream/streamCounter';
import type { CommandRegistry } from './registry';

const COUNTER_COOLDOWN_MS = 3_000;

export const registerCounterCommands = (registry: CommandRegistry, prefix: string): void => {
  registry.register({
    ...codeCommand('count'),
    cooldownMs: COUNTER_COOLDOWN_MS,
    cooldownScope: 'user',
    run: async ({ displayName, roles, args, reply, releaseCooldown }) => {
      const t = messages();
      const parsed = parseCountArgs(args);

      if (parsed.kind === 'show') {
        const current = await getStreamCounter();
        await reply(
          current
            ? t.counter.show(displayName, current.label, current.value)
            : t.counter.empty(displayName, prefix),
        );
        return;
      }

      if (!roles.isBroadcaster && !roles.isMod) {
        releaseCooldown();
        await reply(t.denied(displayName));
        return;
      }

      if (parsed.kind === 'invalid') {
        releaseCooldown();
        await reply(t.counter.usage(displayName, prefix));
        return;
      }

      if (parsed.kind === 'clear') {
        await clearStreamCounter();
        await reply(t.counter.cleared(displayName));
        return;
      }

      if (parsed.kind === 'reset') {
        const next = await resetStreamCounter();
        if (!next) {
          releaseCooldown();
          await reply(t.counter.empty(displayName, prefix));
          return;
        }
        await reply(t.counter.reset(displayName, next.label));
        return;
      }

      const patch =
        parsed.kind === 'set'
          ? { value: parsed.value }
          : parsed.kind === 'label'
            ? { label: parsed.label }
            : { value: parsed.value, label: parsed.label };

      const result = await setStreamCounter(patch);
      if (!result.ok) {
        releaseCooldown();
        await reply(t.counter.usage(displayName, prefix));
        return;
      }
      await reply(t.counter.updated(displayName, result.counter.label, result.counter.value));
    },
  });

  const registerStep = (name: 'count+' | 'count-', sign: 1 | -1) => {
    registry.register({
      ...codeCommand(name),
      cooldownMs: COUNTER_COOLDOWN_MS,
      cooldownScope: 'global',
      run: async ({ displayName, roles, args, reply, releaseCooldown }) => {
        const t = messages();
        if (!roles.isBroadcaster && !roles.isMod) {
          releaseCooldown();
          await reply(t.denied(displayName));
          return;
        }

        const parsed = parseStepArgs(args, sign);
        if (parsed.kind === 'invalid') {
          releaseCooldown();
          await reply(t.counter.usage(displayName, prefix));
          return;
        }

        const next = await stepStreamCounter(parsed.amount);
        await reply(t.counter.updated(displayName, next.label, next.value));
      },
    });
  };

  registerStep('count+', 1);
  registerStep('count-', -1);
};
