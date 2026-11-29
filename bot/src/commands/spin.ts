// Команды рулетки: !spin и !spinstats. Алиасы и кулдауны — из старого fox-sphere, тексты — shared/i18n.
import type { ChatAnnounceColor, RouletteSpinResultPayload } from '../../../shared/events';
import { ROULETTE_PRICE, SPIN_COOLDOWN_MS, SPIN_STATS_COOLDOWN_MS } from '../../../shared/roulette';
import { codeCommand } from '../../../shared/commands';
import { watchAchievements } from '../economy/achievements';
import { getJackpot } from '../economy/bank';
import { messages } from '../core/language';
import { emitEvent } from '../core/socket';
import { NotEnoughCoinsError, runSpin } from '../games/roulette';
import type { PlaySpin } from '../games/spinStage';
import type { CommandRegistry } from './registry';
import type { CommandContext } from './types';

export type SpinDeps = {
  prefix: string;
  playSpin: PlaySpin;
  // false — анонс не ушёл (нет прав): тогда тот же текст пишется обычным сообщением
  announce: (text: string, color: ChatAnnounceColor) => Promise<boolean>;
  // XP-приз зрителю и стриму: начисляет сразу, а возвращает показ (оверлей, level-up в чат),
  // который вызывается, когда лента встала
  awardPrizeXp: (ctx: CommandContext, xp: number) => Promise<() => Promise<void>>;
};

const resultMessage = (name: string, result: RouletteSpinResultPayload): string | null => {
  switch (result.prizeType) {
    case 'coins':
      return messages().spin.coins(name, result.coinAmount);
    case 'xp':
      return messages().spin.xp(name, result.xpAmount);
    // Пустой результат в чат не идёт: его показывает лента на оверлее
    case 'empty':
    case 'jackpot':
      return null;
  }
};

export const registerSpinCommands = (registry: CommandRegistry, deps: SpinDeps): void => {
  const { prefix, playSpin, announce, awardPrizeXp } = deps;

  // В момент остановки ленты: банк в шапке, ответ в чат и показ XP
  const onStop = async (
    ctx: CommandContext,
    result: RouletteSpinResultPayload,
    showXp: (() => Promise<void>) | null,
    announceAchievements: () => Promise<void>,
  ) => {
    try {
      emitEvent('stream:jackpot-updated', await getJackpot());
    } catch (error) {
      console.error('[spin] не удалось показать банк:', error);
    }

    if (result.jackpotWon) {
      const headline = messages().spin.jackpotAnnounce(ctx.displayName);
      if (!(await announce(headline, 'blue'))) await ctx.reply(headline);
      await ctx.reply(
        messages().spin.jackpotResult(ctx.displayName, result.coinAmount, result.jackpotTotalAfter),
      );
      await announceAchievements();
      return;
    }

    const message = resultMessage(ctx.displayName, result);
    if (message) await ctx.reply(message);
    await showXp?.();
    await announceAchievements();
  };

  registry.register({
    ...codeCommand('spin'),
    cooldownMs: SPIN_COOLDOWN_MS,
    cooldownMessage: (name, seconds) => messages().spin.cooldown(name, seconds, prefix),
    run: async (ctx) => {
      const { viewer, displayName, reply, releaseCooldown } = ctx;
      if (viewer.coins < ROULETTE_PRICE) {
        releaseCooldown();
        await reply(messages().spin.notEnough(displayName, ROULETTE_PRICE, viewer.coins));
        return;
      }

      let showXp: (() => Promise<void>) | null = null;
      // Ачивки (спины, джекпоты, призы) считаются из базы: до спина снимок, после остановки ленты сверка
      let announceAchievements: () => Promise<void> = async () => {};

      // Остановку ленты не ждём: XP за это же сообщение не должен зависеть от очереди вращений
      void playSpin(
        async () => {
          const checkAchievements = await watchAchievements({
            viewerId: viewer.id,
            twitchId: viewer.twitchId,
            username: displayName,
          });
          const result = await runSpin({ viewerId: viewer.id, twitchId: viewer.twitchId, username: displayName });
          console.log(
            `[spin] ${displayName}: ${result.prizeType}, монет ${result.coinAmount}, XP ${result.xpAmount}, ` +
              `банк после спина ${result.jackpotTotalAfter}`,
          );
          announceAchievements = checkAchievements;
          if (result.xpAmount > 0) {
            // Спин уже оплачен и сыгран: сбой начисления XP не должен его отменять (как в старом боте)
            showXp = await awardPrizeXp(ctx, result.xpAmount).catch((error: unknown) => {
              console.error(`[spin] XP-приз для ${displayName} не начислен:`, error);
              return null;
            });
          }
          return result;
        },
        (result) => onStop(ctx, result, showXp, announceAchievements),
      ).catch((error: unknown) => {
        releaseCooldown();
        // Монеты потратили, пока спин ждал очереди: как в старом боте, только запись в лог
        if (error instanceof NotEnoughCoinsError) console.warn(`[spin] ${error.message}`);
        else console.error(`[spin] спин ${displayName} не завершён:`, error);
      });
    },
  });

  registry.register({
    ...codeCommand('spinstats'),
    cooldownMs: SPIN_STATS_COOLDOWN_MS,
    run: async ({ viewer, displayName, reply }) => {
      if (viewer.spinsCount === 0) {
        await reply(messages().spin.statsNone(displayName, prefix));
        return;
      }
      await reply(messages().spin.stats(displayName, viewer.spinsCount, viewer.totalWin, viewer.totalLoss));
    },
  });
};
