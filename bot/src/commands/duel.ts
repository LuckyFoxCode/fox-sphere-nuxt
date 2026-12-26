// !duel @ник - вызов на 50 монет; !duel bot - бой с ботом; !accept и !deny - ответ на вызов.
// Правила и деньги в games/duel.ts, здесь только разбор аргументов и тексты в чат.
import { codeCommand } from '../../../shared/commands';
import { DUEL_CONFIG, parseDuelTarget } from '../../../shared/duel';
import { formatHeroNameWithAscension, getHeroById } from '../../../shared/heroes';
import { messages } from '../core/language';
import { watchAchievements } from '../economy/achievements';
import { acceptChallenge, declineChallenge, fightBot, openChallenge, peekChallenger, sayAfter, showDuelFight } from '../games/duel';
import { acceptPartyInvite, declinePartyInvite, hasPartyInviteFor } from '../games/tower';
import type { CommandRegistry } from './registry';

export const registerDuelCommands = (registry: CommandRegistry, prefix: string): void => {
  registry.register({
    ...codeCommand('duel'),
    cooldownMs: DUEL_CONFIG.CHALLENGE_COOLDOWN_MS,
    run: async ({ viewer, displayName, args, reply, releaseCooldown }) => {
      const t = messages().duel;
      const target = parseDuelTarget(args);
      if (!target) {
        releaseCooldown();
        await reply(t.usage(displayName, prefix));
        return;
      }

      if (target.kind === 'bot') {
        const checkAchievements = await watchAchievements({ viewerId: viewer.id, twitchId: viewer.twitchId, username: displayName });
        const outcome = await fightBot(viewer.id);
        if (outcome.status === 'no-fights') {
          releaseCooldown();
          await reply(t.botNoFights(displayName, DUEL_CONFIG.BOT_FIGHTS_PER_DAY));
          return;
        }
        if (outcome.status === 'broke') {
          releaseCooldown();
          await reply(t.notEnough(displayName, DUEL_CONFIG.STAKE, outcome.have));
          return;
        }
        const hero = formatHeroNameWithAscension(getHeroById(outcome.heroId).name, outcome.ascension);
        const bot = `${getHeroById(outcome.botHeroId).name}, ур. ${outcome.botLevel}`;
        const ms = showDuelFight(
          'bot',
          {
            twitchId: viewer.twitchId,
            name: displayName,
            heroId: outcome.heroId,
            level: outcome.level,
            skin: outcome.heroSkin,
            ascension: outcome.ascension,
          },
          { name: 'Bot', heroId: outcome.botHeroId, level: outcome.botLevel },
          outcome.fight,
        );
        // Итог и ачивки после анимации: ступень не должна всплыть раньше, чем закончится бой
        sayAfter(ms, async () => {
          await reply(
            outcome.won
              ? t.botWon(displayName, hero, bot, outcome.streak, outcome.left, outcome.xp, outcome.levelUp)
              : t.botLost(displayName, hero, bot, DUEL_CONFIG.STAKE, outcome.left, outcome.xp, outcome.levelUp),
          );
          await checkAchievements();
        });
        return;
      }

      const result = await openChallenge(
        viewer,
        displayName,
        target,
        async (opponentName) => {
          await reply(t.expired(displayName, opponentName));
        },
        prefix,
      );
      if (result.status !== 'opened') releaseCooldown();
      switch (result.status) {
        case 'busy':
          return reply(t.busy(displayName));
        case 'cannot':
          return reply(t.cannotChallenge(displayName, target.login));
        case 'not-found':
          return reply(t.notFound(displayName, target.login));
        case 'opponent-busy':
          return reply(t.opponentBusy(displayName, result.opponent));
        case 'not-enough':
          return reply(t.notEnough(displayName, DUEL_CONFIG.STAKE, result.have));
        case 'opponent-broke':
          return reply(t.opponentBroke(displayName, result.opponent, DUEL_CONFIG.STAKE));
        case 'opened':
          return reply(
            t.challenge(
              displayName,
              formatHeroNameWithAscension(result.hero, result.ascension),
              result.level,
              result.opponent,
              DUEL_CONFIG.STAKE,
              Math.round(DUEL_CONFIG.CHALLENGE_TTL_MS / 1000),
              prefix,
            ),
          );
      }
    },
  });

  registry.register({
    ...codeCommand('accept'),
    cooldownMs: 2000,
    run: async ({ viewer, displayName, reply, releaseCooldown }) => {
      // Сначала проверяем приглашение в кооп-пати Башни (попытка хоста списывается только при принятии)
      if (hasPartyInviteFor(viewer.twitchId)) {
        const party = acceptPartyInvite(viewer.twitchId);
        if (party.status === 'queued') {
          if (party.position > 1) await reply(messages().tower.queued(party.host, party.position));
          return;
        }
      }

      const t = messages().duel;
      const challenger = peekChallenger(viewer.twitchId);
      const checkOpponent = await watchAchievements({ viewerId: viewer.id, twitchId: viewer.twitchId, username: displayName });
      const checkChallenger = challenger
        ? await watchAchievements({ viewerId: challenger.viewerId, twitchId: challenger.twitchId, username: challenger.name })
        : async () => {};
      const outcome = await acceptChallenge(viewer.twitchId);
      if (outcome.status === 'none') {
        releaseCooldown();
        await reply(t.nothingToAccept(displayName));
        return;
      }
      if (outcome.status === 'broke') {
        await reply(t.acceptFailed(displayName, outcome.who, outcome.stake));
        return;
      }
      const { winner, loser, pot } = outcome;
      const ms = showDuelFight('duel', outcome.challenger, outcome.opponent, outcome.fight);
      sayAfter(ms, async () => {
        await reply(
          t.fought(
            winner.name,
            formatHeroNameWithAscension(getHeroById(winner.heroId).name, winner.ascension),
            winner.level,
            loser.name,
            formatHeroNameWithAscension(getHeroById(loser.heroId).name, loser.ascension),
            loser.level,
            pot,
          ),
        );
        await checkChallenger();
        await checkOpponent();
      });
    },
  });

  registry.register({
    ...codeCommand('deny'),
    cooldownMs: 2000,
    run: async ({ viewer, displayName, reply, releaseCooldown }) => {
      const partyDeclined = declinePartyInvite(viewer.twitchId);
      if (partyDeclined) {
        await reply(messages().tower.partyDeclined(partyDeclined.host, partyDeclined.helper));
        return;
      }

      const t = messages().duel;
      const declined = declineChallenge(viewer.twitchId);
      if (!declined) {
        releaseCooldown();
        await reply(t.nothingToAccept(displayName));
        return;
      }
      await reply(t.declined(declined.challenger, declined.opponent));
    },
  });
};
