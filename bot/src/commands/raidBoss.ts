// !boss: вступить в бой с рейд-боссом, пока он ждёт; дальше герой бьёт сам. Молчит, чтобы не шуметь в чате:
// ни «ты вступил», ни «босса нет». !bossstart - вызвать босса вручную (стример), для проверки.
import { codeCommand } from '../../../shared/commands';
import { messages } from '../core/language';
import { joinRaidBoss, startRaidBoss } from '../games/raidBoss';
import type { CommandRegistry } from './registry';

export const registerRaidBossCommands = (registry: CommandRegistry): void => {
  registry.register({
    ...codeCommand('boss'),
    cooldownMs: 2000,
    run: async ({ viewer, displayName, releaseCooldown }) => {
      const result = await joinRaidBoss(viewer, displayName);
      if (result !== 'joined') releaseCooldown();
    },
  });

  registry.register({
    ...codeCommand('bossstart'),
    cooldownMs: 3000,
    cooldownScope: 'global',
    run: async ({ displayName, roles, reply, releaseCooldown }) => {
      const t = messages();
      if (!roles.isBroadcaster) {
        releaseCooldown();
        await reply(t.denied(displayName));
        return;
      }
      const result = startRaidBoss({ source: { kind: 'admin', by: null } });
      if (result.status === 'busy') {
        releaseCooldown();
        await reply(t.raidBoss.busy(displayName));
      }
    },
  });
};
