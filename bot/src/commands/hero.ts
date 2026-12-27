// !buy hero <имя> (алиас !купить), !use hero <имя> / !use skin <1|15|50|auto> (алиасы !надеть, !активировать)
// и !shop (!магазин, !витрина). Смену героя и скина оверлей узнаёт сразу из `hero:changed`.
import {
  ascensionStars,
  findHeroByTerm,
  getHeroById,
  getReleasedHeroes,
  getShopHeroes,
  type HeroAccessContext,
  type HeroReleaseOverrides,
} from '../../../shared/heroes';
import { formatPassiveTierLabel, getPassiveTier } from '../../../shared/passives';
import { codeCommand } from '../../../shared/commands';
import { config } from '../core/config';
import { getActiveHero, getHeroReleases, listOwnedHeroIds } from '../economy/heroes';
import {
  performAscendHero,
  performBuyFruit,
  performBuyHero,
  performEquipHero,
  performSetHeroSkin,
  type HeroActionActor,
} from '../economy/heroActions';
import { messages } from '../core/language';
import { emitEvent } from '../core/socket';
import type { CommandRegistry } from './registry';

const BUY_COOLDOWN_MS = 5000;
const USE_COOLDOWN_MS = 5000;
const SHOP_COOLDOWN_MS = 30_000;

const FRUIT_WORDS: ReadonlySet<string> = new Set(['fruit', 'фрукт']);
const HERO_CATEGORIES: ReadonlySet<string> = new Set(['hero', 'герой']);
const SKIN_CATEGORIES: ReadonlySet<string> = new Set(['skin', 'скин', 'скін']);
const AUTO_WORDS: ReadonlySet<string> = new Set(['auto', 'авто', 'max', 'макс']);

// «hero chief goblin» → категория «hero», название «chief goblin»; null — аргументов не хватает
const parseItemArgs = (args: readonly string[]): { category: string; term: string } | null => {
  const [category, ...rest] = args.map((arg) => arg.trim()).filter((arg) => arg.length > 0);
  if (!category || rest.length === 0) return null;
  return { category: category.toLowerCase(), term: rest.join(' ').toLowerCase() };
};

const buyableHeroNames = (releases: HeroReleaseOverrides): string =>
  getShopHeroes(releases).map((hero) => hero.name).join(', ');
const visibleHeroNames = (releases: HeroReleaseOverrides): string =>
  getReleasedHeroes(releases).map((hero) => hero.name).join(', ');

const accessOf = (
  twitchId: string,
  roles: { isBroadcaster: boolean; isSubscriber: boolean; isMod: boolean },
): HeroAccessContext => ({
  isBroadcaster: roles.isBroadcaster,
  isSubscriber: roles.isSubscriber,
  isMod: roles.isMod,
  isBot: config.botId !== '' && twitchId === config.botId,
});

const actorOf = (
  viewer: { id: number; twitchId: string },
  displayName: string,
  roles: { isBroadcaster: boolean; isSubscriber: boolean; isMod: boolean },
): HeroActionActor => ({
  viewerId: viewer.id,
  twitchId: viewer.twitchId,
  displayName,
  access: accessOf(viewer.twitchId, roles),
});

export const registerHeroCommands = (registry: CommandRegistry, prefix: string): void => {
  registry.register({
    ...codeCommand('buy'),
    cooldownMs: BUY_COOLDOWN_MS,
    run: async ({ viewer, displayName, roles, args, reply, releaseCooldown }) => {
      const t = messages().hero;
      const actor = actorOf(viewer, displayName, roles);

      if (FRUIT_WORDS.has((args[0] ?? '').trim().toLowerCase())) {
        const fruit = await performBuyFruit(actor);
        if (fruit.status === 'eaten') {
          await reply(t.fruitBought(displayName, fruit.hero.name, fruit.level, fruit.price, fruit.coinsAfter));
        } else if (fruit.status === 'max-level') {
          releaseCooldown();
          await reply(t.fruitMaxLevel(displayName, fruit.hero.name));
        } else if (fruit.status === 'insufficient-funds') {
          releaseCooldown();
          await reply(t.fruitNotEnough(displayName, fruit.hero.name, fruit.price, fruit.coins, fruit.shortfall));
        } else {
          releaseCooldown();
        }
        return;
      }

      const parsed = parseItemArgs(args);
      if (!parsed || !HERO_CATEGORIES.has(parsed.category)) {
        releaseCooldown();
        await reply(t.buyUsage(displayName, prefix));
        return;
      }

      const hero = findHeroByTerm(parsed.term);
      if (!hero) {
        const releases = await getHeroReleases();
        releaseCooldown();
        await reply(t.unknown(displayName, buyableHeroNames(releases)));
        return;
      }

      const result = await performBuyHero(actor, hero.id);
      if (result.status === 'unknown-hero' || result.status === 'not-released') {
        const releases = await getHeroReleases();
        releaseCooldown();
        await reply(t.unknown(displayName, buyableHeroNames(releases)));
      } else if (result.status === 'role-only') {
        releaseCooldown();
        await reply(t.roleOnly(displayName, result.hero.name, result.requiredRole, prefix));
      } else if (result.status === 'already-owned') {
        releaseCooldown();
        await reply(t.alreadyOwned(displayName, result.hero.name));
      } else if (result.status === 'insufficient-funds') {
        releaseCooldown();
        await reply(t.notEnough(displayName, result.hero.name, result.hero.price, result.coins, result.shortfall));
      } else {
        await reply(t.bought(displayName, result.hero.name, result.hero.price, result.coinsAfter, prefix));
      }
    },
  });

  registry.register({
    ...codeCommand('use'),
    cooldownMs: USE_COOLDOWN_MS,
    run: async ({ viewer, displayName, roles, args, reply, releaseCooldown }) => {
      const t = messages().hero;
      const actor = actorOf(viewer, displayName, roles);
      const parsed = parseItemArgs(args);

      if (!parsed) {
        releaseCooldown();
        await reply(t.useUsage(displayName, prefix));
        return;
      }

      // Переключение скина эволюции активного героя: `!use skin 1|2|3|auto` (также принимает уровни 15/50)
      if (SKIN_CATEGORIES.has(parsed.category)) {
        const active = await getActiveHero(viewer.id, actor.access);
        const def = getHeroById(active.heroId);
        if (!def.evolutions?.length) {
          releaseCooldown();
          await reply(t.skinNoEvolutions(displayName, def.name));
          return;
        }
        // Индекс 1 -> базовый (ур. 1), 2 -> evolutions[0] (ур. 15), 3 -> evolutions[1] (ур. 50)
        const stageTiers = [1, ...def.evolutions.map((evo) => evo.minLevel)];
        const stageLabels = stageTiers.map((_, idx) => String(idx + 1)).join('|');
        let nextTier: number | null;
        let displayStage: number | null = null;

        if (AUTO_WORDS.has(parsed.term)) {
          nextTier = null;
        } else {
          const num = Number.parseInt(parsed.term, 10);
          if (!Number.isInteger(num)) {
            releaseCooldown();
            await reply(t.skinUsage(displayName, prefix, stageLabels));
            return;
          }
          if (num >= 1 && num <= stageTiers.length) {
            nextTier = stageTiers[num - 1]!;
            displayStage = num;
          } else {
            const matchedIndex = stageTiers.indexOf(num);
            if (matchedIndex === -1) {
              releaseCooldown();
              await reply(t.skinUsage(displayName, prefix, stageLabels));
              return;
            }
            nextTier = num;
            displayStage = matchedIndex + 1;
          }
        }

        const skinResult = await performSetHeroSkin(actor, nextTier);
        if (skinResult.status === 'no-evolutions') {
          releaseCooldown();
          await reply(t.skinNoEvolutions(displayName, def.name));
        } else if (skinResult.status === 'locked') {
          releaseCooldown();
          await reply(t.skinLocked(displayName, def.name, skinResult.needLevel, skinResult.currentLevel));
        } else if (skinResult.status === 'changed') {
          await reply(t.skinChanged(displayName, def.name, displayStage));
        } else {
          releaseCooldown();
        }
        return;
      }

      if (!HERO_CATEGORIES.has(parsed.category)) {
        releaseCooldown();
        await reply(t.useUsage(displayName, prefix));
        return;
      }

      const hero = findHeroByTerm(parsed.term);
      if (!hero) {
        const releases = await getHeroReleases();
        releaseCooldown();
        await reply(t.unknown(displayName, visibleHeroNames(releases)));
        return;
      }

      const result = await performEquipHero(actor, hero.id);
      if (result.status === 'unknown-hero' || result.status === 'not-released') {
        const releases = await getHeroReleases();
        releaseCooldown();
        await reply(t.unknown(displayName, visibleHeroNames(releases)));
      } else if (result.status === 'access-denied') {
        releaseCooldown();
        await reply(t.accessDenied(displayName, result.hero.name, result.hero.access as 'sub' | 'mod' | 'supermod'));
      } else if (result.status === 'not-owned') {
        releaseCooldown();
        await reply(t.notOwned(displayName, result.hero.name, prefix));
      } else if (result.status === 'already-active') {
        releaseCooldown();
        await reply(t.alreadyActive(displayName, result.hero.name));
      } else {
        await reply(t.equipped(displayName, result.hero.name));
      }
    },
  });

  registry.register({
    ...codeCommand('ascend'),
    cooldownMs: BUY_COOLDOWN_MS,
    run: async ({ viewer, displayName, roles, reply, releaseCooldown }) => {
      const t = messages().hero;
      const actor = actorOf(viewer, displayName, roles);
      const active = await getActiveHero(viewer.id, actor.access);
      const result = await performAscendHero(actor);

      if (result.status === 'not-eligible') {
        releaseCooldown();
        await reply(t.ascendNotEligible(displayName, result.hero.name));
      } else if (result.status === 'need-level') {
        releaseCooldown();
        await reply(t.ascendNeedLevel(displayName, result.hero.name, result.needLevel, result.currentLevel));
      } else if (result.status === 'max-ascension') {
        releaseCooldown();
        await reply(t.ascendMax(displayName, result.hero.name));
      } else if (result.status === 'insufficient-funds') {
        releaseCooldown();
        await reply(
          t.ascendNotEnough(
            displayName,
            result.hero.name,
            ascensionStars(result.nextAscension),
            result.price,
            result.coins,
            result.shortfall,
          ),
        );
      } else if (result.status === 'ascended') {
        const stars = ascensionStars(result.ascension);
        const tierLabel = formatPassiveTierLabel(getPassiveTier(result.hero, active.level, result.ascension));
        await reply(t.ascendDone(displayName, result.hero.name, stars, tierLabel, result.price, result.coinsAfter));
      } else {
        releaseCooldown();
      }
    },
  });

  registry.register({
    ...codeCommand('shop'),
    cooldownMs: SHOP_COOLDOWN_MS,
    run: async ({ viewer, displayName, roles }) => {
      const access = accessOf(viewer.twitchId, roles);
      const [ownedHeroIds, active, releases] = await Promise.all([
        listOwnedHeroIds(viewer.id),
        getActiveHero(viewer.id, access),
        getHeroReleases(),
      ]);
      emitEvent('shop:show', {
        userId: viewer.twitchId,
        displayName,
        coins: viewer.coins,
        ownedHeroIds,
        activeHeroId: active.heroId,
        prefix,
        shopHeroIds: getShopHeroes(releases).map((hero) => hero.id),
      });
    },
  });
};
