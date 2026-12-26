// !tower (алиас !башня): герой зрителя идёт на следующий этаж башни.
// !tower party @ник / !tower party bot — кооп-пати 2v1 на босс-этаже (после соло-поражения).
import { codeCommand } from '../../../shared/commands';
import { getEnemy, TOWER_CONFIG } from '../../../shared/tower';
import { parseTowerArgs, TOWER_PARTY_CONFIG } from '../../../shared/towerParty';
import { formatHeroNameWithAscension, getHeroById } from '../../../shared/heroes';
import { messages } from '../core/language';
import {
  checkPartyEligibility,
  enqueueTower,
  enqueueTowerParty,
  hasTowerAttempts,
  isQueued,
  openPartyInvite,
  type TowerOutcome,
  type TowerPartyOutcome,
} from '../games/tower';
import type { CommandRegistry } from './registry';
import type { SpinDeps } from './spin';

const TOWER_COOLDOWN_MS = 5000;

export type TowerDeps = Pick<SpinDeps, 'awardPrizeXp' | 'announce'> & { prefix: string };

export const registerTowerCommand = (registry: CommandRegistry, deps: TowerDeps): void => {
  registry.register({
    ...codeCommand('tower'),
    cooldownMs: TOWER_COOLDOWN_MS,
    run: async (ctx) => {
      const { viewer, displayName, args, reply, releaseCooldown } = ctx;
      const t = messages().tower;
      const parsed = parseTowerArgs(args);

      if (parsed.kind === 'invalid') {
        releaseCooldown();
        await reply(t.partyUsage(displayName, deps.prefix));
        return;
      }

      if (isQueued(viewer.twitchId)) {
        releaseCooldown();
        await reply(t.alreadyQueued(displayName));
        return;
      }

      if (parsed.kind === 'solo') {
        if (!(await hasTowerAttempts(viewer.id))) {
          releaseCooldown();
          await reply(t.noAttempts(displayName, TOWER_CONFIG.ATTEMPTS_PER_DAY));
          return;
        }

        const announce = async (outcome: TowerOutcome): Promise<void> => {
          if (outcome.status === 'no-attempts') return reply(t.noAttempts(displayName, TOWER_CONFIG.ATTEMPTS_PER_DAY));
          if (outcome.status === 'complete') return reply(t.complete(displayName));
          const hero = formatHeroNameWithAscension(getHeroById(outcome.heroId).name, outcome.ascension);
          const enemy = getEnemy(outcome.floor).name;
          if (outcome.accountXp > 0) {
            const showXp = await deps.awardPrizeXp(ctx, outcome.accountXp);
            await showXp().catch((error: unknown) => console.error(`[tower] XP ${displayName} не показан:`, error));
          }
          await reply(
            outcome.fight.won
              ? t.won(displayName, hero, outcome.floor, enemy, outcome.coins, outcome.xp, outcome.levelUp, outcome.left, outcome.accountXp)
              : t.lost(displayName, hero, outcome.floor, enemy, outcome.xp, outcome.levelUp, outcome.left, outcome.accountXp),
          );
          if (outcome.firstConquer) {
            await deps.announce(t.conquered(displayName, hero, outcome.coins, outcome.accountXp), 'orange');
          }
        };

        const position = enqueueTower({ viewerId: viewer.id, twitchId: viewer.twitchId, displayName, announce });
        // Первому в очереди писать не нужно: его бой начнётся сразу и итог придёт после него
        if (position > 1) await reply(t.queued(displayName, position));
        return;
      }

      // --- Кооп-пати на босс-этаж (!tower party @ник / !tower party bot) ---
      const check = await checkPartyEligibility(viewer.id);
      if (!check.ok) {
        releaseCooldown();
        switch (check.reason) {
          case 'no-attempts':
            return reply(t.noAttempts(displayName, TOWER_CONFIG.ATTEMPTS_PER_DAY));
          case 'complete':
            return reply(t.complete(displayName));
          case 'no-party-limit':
            return reply(t.partyNoLimit(displayName, TOWER_PARTY_CONFIG.PARTY_FIGHTS_PER_DAY));
          case 'not-boss':
            return reply(t.partyNotBossFloor(displayName, check.floor));
          case 'need-solo-fail':
            return reply(t.partyNeedSoloFail(displayName, check.floor, deps.prefix));
        }
      }

      const announceParty = async (outcome: TowerPartyOutcome): Promise<void> => {
        switch (outcome.status) {
          case 'no-attempts':
            return reply(t.noAttempts(displayName, TOWER_CONFIG.ATTEMPTS_PER_DAY));
          case 'complete':
            return reply(t.complete(displayName));
          case 'no-party-limit':
            return reply(t.partyNoLimit(displayName, TOWER_PARTY_CONFIG.PARTY_FIGHTS_PER_DAY));
          case 'not-boss':
            return reply(t.partyNotBossFloor(displayName, outcome.floor));
          case 'need-solo-fail':
            return reply(t.partyNeedSoloFail(displayName, outcome.floor, deps.prefix));
          case 'bot-broke':
            return reply(t.partyBotNotEnough(displayName, TOWER_PARTY_CONFIG.BOT_MERCENARY_COST, outcome.have));
          case 'fought': {
            const hero = formatHeroNameWithAscension(getHeroById(outcome.heroId).name, outcome.ascension);
            const helperHero = formatHeroNameWithAscension(
              getHeroById(outcome.helper.heroId).name,
              outcome.helper.ascension,
            );
            const helperLabel = outcome.helper.isBot ? 'Bot' : `@${outcome.helper.name}`;
            const boss = getEnemy(outcome.floor).name;
            if (outcome.accountXp > 0) {
              const showXp = await deps.awardPrizeXp(ctx, outcome.accountXp);
              await showXp().catch((error: unknown) => console.error(`[tower-party] XP ${displayName} не показан:`, error));
            }
            await reply(
              outcome.fight.won
                ? t.partyWon(
                    displayName,
                    hero,
                    helperLabel,
                    helperHero,
                    outcome.floor,
                    boss,
                    outcome.coins,
                    outcome.xp,
                    outcome.levelUp,
                    outcome.left,
                    outcome.helperCoins,
                    outcome.accountXp,
                  )
                : t.partyLost(
                    displayName,
                    hero,
                    helperLabel,
                    helperHero,
                    outcome.floor,
                    boss,
                    outcome.xp,
                    outcome.levelUp,
                    outcome.left,
                    outcome.accountXp,
                  ),
            );
            if (outcome.firstConquer) {
              await deps.announce(t.conquered(displayName, hero, outcome.coins, outcome.accountXp), 'orange');
            }
          }
        }
      };

      if (parsed.kind === 'party-bot') {
        if (check.coins < TOWER_PARTY_CONFIG.BOT_MERCENARY_COST) {
          releaseCooldown();
          await reply(t.partyBotNotEnough(displayName, TOWER_PARTY_CONFIG.BOT_MERCENARY_COST, check.coins));
          return;
        }
        const position = enqueueTowerParty({
          hostViewerId: viewer.id,
          hostTwitchId: viewer.twitchId,
          hostDisplayName: displayName,
          helperSource: { kind: 'bot' },
          announce: announceParty,
        });
        if (position > 1) await reply(t.queued(displayName, position));
        return;
      }

      // Приглашение живому зрителю с ожиданием 60 с (!accept / !deny)
      const invite = await openPartyInvite(
        { viewerId: viewer.id, twitchId: viewer.twitchId, displayName },
        check,
        parsed.login,
        deps.prefix,
        {
          announce: announceParty,
          onExpire: async (helperName) => {
            await reply(t.partyExpired(displayName, helperName));
          },
        },
      );
      if (invite.status !== 'opened') releaseCooldown();
      switch (invite.status) {
        case 'busy':
          return reply(t.partyBusy(displayName));
        case 'cannot':
          return reply(t.partyCannotInvite(displayName, parsed.login));
        case 'not-found':
          return reply(t.partyNotFound(displayName, parsed.login));
        case 'helper-busy':
          return reply(t.partyHelperBusy(displayName, invite.helper));
        case 'opened':
          return reply(
            t.partyInvited(
              displayName,
              formatHeroNameWithAscension(invite.hero, invite.ascension),
              invite.floor,
              invite.boss,
              invite.helper,
              Math.round(TOWER_PARTY_CONFIG.INVITE_TTL_MS / 1000),
              deps.prefix,
            ),
          );
      }
    },
  });
};
