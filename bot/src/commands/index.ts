import { codeCommand } from '../../../shared/commands';
import { normalizeSiteUrl } from '../../../shared/seo';
import { messages } from '../core/language';
import { emitEvent } from '../core/socket';
import { registerXpBoostCommand } from './boost';
import { registerDuelCommands } from './duel';
import { registerFishCommand } from './fish';
import { registerFounderCommands } from './founder';
import { registerHeroCommands } from './hero';
import { registerLotteryCommands, type LotteryRunner } from './lottery';
import { registerMusicCommands } from './music';
import { registerPivoCommand } from './pivo';
import { registerRaidBossCommands } from './raidBoss';
import { buildProfilePayload } from './profile';
import { registerVipCommands, type VipDeps } from './vip';
import { CommandRegistry } from './registry';
import { registerSpinCommands, type SpinDeps } from './spin';
import { registerCounterCommands } from './counter';
import { registerTaskCommands } from './task';
import { registerTimerCommands } from './timer';
import { registerTowerCommand } from './tower';
import { createTextCommands } from './text';

export const createRegistry = (deps: SpinDeps & Omit<VipDeps, 'prefix'> & { lottery: LotteryRunner }) => {
  const registry = new CommandRegistry(deps.prefix);

  registerSpinCommands(registry, deps);
  registerFishCommand(registry, deps);
  registerPivoCommand(registry);
  registerHeroCommands(registry, deps.prefix);
  registerVipCommands(registry, deps);
  registerFounderCommands(registry, deps);
  registerLotteryCommands(registry, deps.lottery);
  registerXpBoostCommand(registry, deps.prefix);
  registerTimerCommands(registry, deps.prefix);
  registerTaskCommands(registry, deps.prefix);
  registerCounterCommands(registry, deps.prefix);
  registerTowerCommand(registry, deps);
  registerDuelCommands(registry, deps.prefix);
  registerRaidBossCommands(registry);
  registerMusicCommands(registry);

  registry.register({
    ...codeCommand('coins'),
    cooldownMs: 5000,
    run: async ({ viewer, displayName, reply }) => {
      await reply(messages().coins(displayName, viewer.coins));
    },
  });

  registry.register({
    ...codeCommand('site'),
    cooldownMs: 10_000,
    cooldownScope: 'global',
    run: async ({ displayName, reply }) => {
      await reply(messages().site(displayName, normalizeSiteUrl(process.env.SITE_URL)));
    },
  });

  // Карточка на оверлее: герой, уровень, статы и самые редкие ачивки. В чат ничего не пишем: смотреть её на стриме
  registry.register({
    ...codeCommand('profile'),
    cooldownMs: 10_000,
    run: async ({ viewer, displayName, color, roles }) => {
      emitEvent('profile:show', await buildProfilePayload(viewer, { displayName, color, roles }));
    },
  });

  // Текстовые команды из БД — после кодовых: имя из кода не перекрывается
  registry.setFallback(createTextCommands(deps.prefix));

  return registry;
};
