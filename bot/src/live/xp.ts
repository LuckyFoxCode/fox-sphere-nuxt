import type { Viewer } from '../../../generated/prisma/client';
import { getActiveHeroId } from '../economy/heroes';
import { startAutoXpBoost } from '../economy/xpBoost';
import { awardLotteryXp } from '../games/lottery';
import { config } from '../core/config';
import { prisma } from '../core/db';
import { language, messages } from '../core/language';
import { emitEvent } from '../core/socket';
import { addStreamXp } from '../stream/stream';
import type { LiveBase } from './types';

// Всё, что идёт после начисления XP: шапка стрима, наклейки и сообщения о новых уровнях, билет лотереи
export const createXpHelpers = ({ chat, channel, showBotMessage }: LiveBase) => {
  const announceStreamLevel = async (lvl: number) => {
    console.log(`[stream] стрим достиг уровня ${lvl}`);
    // Как в старом боте: в dev только лог
    if (!config.isProduction) return;
    const text = messages().streamLevelUp(lvl);
    await chat.say(channel, text);
    await showBotMessage(text);
  };

  const announceViewerLevel = async (username: string, lvl: number, reply: (text: string) => Promise<void>) => {
    // Как в старом боте: в dev только лог, чтобы не поздравлять вторым после боевого
    if (!config.isProduction) {
      console.log(`[xp] dev: ${username} достиг(ла) уровня ${lvl}, в чат не отправляется`);
      return;
    }
    await reply(messages().levelUp(username, lvl));
  };

  // Сбой героя или сокета не должен съесть сообщение о level-up в чат
  const showViewerLevelUp = async (
    { viewer, username }: { viewer: Viewer; username: string },
    award: { lvl: number; fromLvl: number; totalXp: number },
  ) => {
    try {
      const heroId = await getActiveHeroId(viewer.id);
      const hero = await prisma.viewerHero.findUnique({
        where: { viewerId_heroId: { viewerId: viewer.id, heroId } },
      });
      emitEvent('user:level-up', {
        userId: viewer.twitchId,
        username,
        newLevel: award.lvl,
        fromLevel: award.fromLvl,
        xp: award.totalXp,
        heroId,
        heroLevel: hero?.level ?? 1,
      });
    } catch (error) {
      console.error(`[xp] наклейка level-up для ${username} не показана:`, error);
    }
  };

  // После начисления XP: шапка стрима и сообщения о новых уровнях в чат
  const showXpAward = async (
    who: { viewer: Viewer; username: string },
    award: { lvl: number; fromLvl: number; totalXp: number; leveledUp: boolean },
    reply: (text: string) => Promise<void>,
    stream: Awaited<ReturnType<typeof addStreamXp>> | null,
  ) => {
    if (stream) emitEvent('stream:xp-updated', stream.state);

    if (award.leveledUp) {
      // Наклейка на оверлее, из любого источника XP и в любом окружении (в dev в чат не пишем, а наклейка нужна)
      await showViewerLevelUp(who, award);
      await announceViewerLevel(who.username, award.lvl, reply);
    }
    if (stream?.leveledUp) {
      // Как в старом боте: новый уровень стрима включает буст на 30 минут, если другого нет
      await startAutoXpBoost().catch((error: unknown) =>
        console.error('[xpboost] авто-буст не включился:', error),
      );
      await announceStreamLevel(stream.state.lvl);
    }
  };

  // Ошибка XP стрима не должна съедать сообщение о level-up зрителя
  const tryAddStreamXp = (amount: number) =>
    addStreamXp(amount).catch((error: unknown) => {
      console.error('[stream] не удалось начислить XP стриму:', error);
      return null;
    });

  // +1 недельный XP за сообщение; на сотом выдаётся билет. Сбой здесь не должен съесть обычный XP
  const countLotteryTicket = async (displayName: string, userId: string, viewer: Viewer) => {
    try {
      if ((await awardLotteryXp(viewer)) !== 'ticket') return;
      console.log(`[lottery] ${displayName} получает билет`);
      emitEvent('lottery:ticket', { userId, username: displayName, lang: language() });
      // Как в старом боте: в dev только оверлей, в чат пишет боевой бот
      if (!config.isProduction) return;
      const text = messages().lottery.ticketEarned(displayName);
      await chat.say(channel, text);
      await showBotMessage(text);
    } catch (error) {
      console.error(`[lottery] недельный XP для ${displayName} не начислен:`, error);
    }
  };

  return { showXpAward, tryAddStreamXp, countLotteryTicket };
};

export type XpHelpers = ReturnType<typeof createXpHelpers>;
