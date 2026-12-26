// !buy hero <имя> (алиас !купить), !use hero <имя> / !use skin <1|15|50|auto> (алиасы !надеть, !активировать)
// и !shop (!магазин, !витрина). Смену героя и скина оверлей узнаёт сразу из `hero:changed`.
import {
  ascensionStars,
  findHeroByTerm,
  getHeroById,
  getReleasedHeroes,
  getShopHeroes,
  isHeroReleased,
  isRoleGrantedHero,
  type HeroAccessContext,
  type HeroReleaseOverrides,
} from '../../../shared/heroes';
import { formatPassiveTierLabel, getPassiveTier } from '../../../shared/passives';
import { codeCommand } from '../../../shared/commands';
import { config } from '../core/config';
import { watchAchievements } from '../economy/achievements';
import {
  ascendHero,
  buyFruit,
  buyHero,
  equipHero,
  getActiveHero,
  getHeroReleases,
  listOwnedHeroIds,
  setHeroSkin,
} from '../economy/heroes';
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

export const registerHeroCommands = (registry: CommandRegistry, prefix: string): void => {
  registry.register({
    ...codeCommand('buy'),
    cooldownMs: BUY_COOLDOWN_MS,
    run: async ({ viewer, displayName, roles, args, reply, releaseCooldown }) => {
      const t = messages().hero;
      const access = accessOf(viewer.twitchId, roles);

      if (FRUIT_WORDS.has((args[0] ?? '').trim().toLowerCase())) {
        const active = await getActiveHero(viewer.id, access);
        const heroName = getHeroById(active.heroId).name;
        const checkAchievements = await watchAchievements({
          viewerId: viewer.id,
          twitchId: viewer.twitchId,
          username: displayName,
        });
        const fruit = await buyFruit(viewer.id, active.heroId);
        if (fruit.status === 'eaten') {
          emitEvent('hero:level-up', {
            userId: viewer.twitchId,
            username: displayName,
            heroId: active.heroId,
            fromLevel: fruit.level - 1,
            newLevel: fruit.level,
          });
          // Если уровень открыл новую стадию эволюции — сразу обновляем спрайт на полосе
          if (fruit.skin !== active.skin) {
            emitEvent('hero:changed', { userId: viewer.twitchId, heroId: active.heroId, skin: fruit.skin });
          }
          await checkAchievements();
          console.log(`[hero] ${displayName}: фрукт ${active.heroId} -> ${fruit.level} за ${fruit.price}`);
          await reply(t.fruitBought(displayName, heroName, fruit.level, fruit.price, fruit.coinsAfter));
        } else {
          releaseCooldown();
          await reply(
            fruit.status === 'max-level'
              ? t.fruitMaxLevel(displayName, heroName)
              : t.fruitNotEnough(displayName, heroName, fruit.price, fruit.coins, fruit.shortfall),
          );
        }
        return;
      }

      const parsed = parseItemArgs(args);
      if (!parsed || !HERO_CATEGORIES.has(parsed.category)) {
        releaseCooldown();
        await reply(t.buyUsage(displayName, prefix));
        return;
      }

      const releases = await getHeroReleases();
      const hero = findHeroByTerm(parsed.term);
      if (!hero || (!isHeroReleased(hero, releases) && !roles.isBroadcaster)) {
        releaseCooldown();
        await reply(t.unknown(displayName, buyableHeroNames(releases)));
        return;
      }

      if (isRoleGrantedHero(hero)) {
        releaseCooldown();
        await reply(t.roleOnly(displayName, hero.name, hero.access as 'sub' | 'mod' | 'supermod', prefix));
        return;
      }

      const result = await buyHero(viewer.id, hero);
      if (result.status === 'already-owned') {
        releaseCooldown();
        await reply(t.alreadyOwned(displayName, hero.name));
      } else if (result.status === 'insufficient-funds') {
        releaseCooldown();
        await reply(t.notEnough(displayName, hero.name, hero.price, result.coins, result.shortfall));
      } else {
        console.log(`[hero] ${displayName}: купил ${hero.id} за ${hero.price}`);
        await reply(t.bought(displayName, hero.name, hero.price, result.coinsAfter, prefix));
      }
    },
  });

  registry.register({
    ...codeCommand('use'),
    cooldownMs: USE_COOLDOWN_MS,
    run: async ({ viewer, displayName, roles, args, reply, releaseCooldown }) => {
      const t = messages().hero;
      const access = accessOf(viewer.twitchId, roles);
      const parsed = parseItemArgs(args);

      if (!parsed) {
        releaseCooldown();
        await reply(t.useUsage(displayName, prefix));
        return;
      }

      // Переключение скина эволюции активного героя: `!use skin 1|2|3|auto` (также принимает уровни 15/50)
      if (SKIN_CATEGORIES.has(parsed.category)) {
        const active = await getActiveHero(viewer.id, access);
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

        const skinResult = await setHeroSkin(viewer.id, active.heroId, nextTier);
        if (skinResult.status === 'no-evolutions') {
          releaseCooldown();
          await reply(t.skinNoEvolutions(displayName, def.name));
        } else if (skinResult.status === 'locked') {
          releaseCooldown();
          await reply(t.skinLocked(displayName, def.name, skinResult.needLevel, skinResult.currentLevel));
        } else {
          emitEvent('hero:changed', { userId: viewer.twitchId, heroId: active.heroId, skin: skinResult.skin });
          await reply(t.skinChanged(displayName, def.name, displayStage));
        }
        return;
      }

      if (!HERO_CATEGORIES.has(parsed.category)) {
        releaseCooldown();
        await reply(t.useUsage(displayName, prefix));
        return;
      }

      const releases = await getHeroReleases();
      const hero = findHeroByTerm(parsed.term);
      if (!hero) {
        releaseCooldown();
        await reply(t.unknown(displayName, visibleHeroNames(releases)));
        return;
      }

      // Скрытых героев нельзя «подсмотреть» перебором, если это не стример и героя нет в коллекции зрителя
      if (!isHeroReleased(hero, releases) && !roles.isBroadcaster) {
        const owned = await listOwnedHeroIds(viewer.id);
        if (!owned.includes(hero.id)) {
          releaseCooldown();
          await reply(t.unknown(displayName, visibleHeroNames(releases)));
          return;
        }
      }

      const result = await equipHero(viewer.id, hero.id, access);
      if (result.status === 'access-denied') {
        releaseCooldown();
        await reply(t.accessDenied(displayName, hero.name, hero.access as 'sub' | 'mod' | 'supermod'));
      } else if (result.status === 'not-owned') {
        releaseCooldown();
        await reply(t.notOwned(displayName, hero.name, prefix));
      } else if (result.status === 'already-active') {
        releaseCooldown();
        await reply(t.alreadyActive(displayName, hero.name));
      } else {
        console.log(`[hero] ${displayName}: надел ${hero.id} (${result.skin})`);
        emitEvent('hero:changed', { userId: viewer.twitchId, heroId: hero.id, skin: result.skin });
        await reply(t.equipped(displayName, hero.name));
      }
    },
  });

  registry.register({
    ...codeCommand('ascend'),
    cooldownMs: BUY_COOLDOWN_MS,
    run: async ({ viewer, displayName, roles, reply, releaseCooldown }) => {
      const t = messages().hero;
      const access = accessOf(viewer.twitchId, roles);
      const active = await getActiveHero(viewer.id, access);
      const def = getHeroById(active.heroId);
      const result = await ascendHero(viewer.id, active.heroId);

      if (result.status === 'not-eligible') {
        releaseCooldown();
        await reply(t.ascendNotEligible(displayName, def.name));
      } else if (result.status === 'need-level') {
        releaseCooldown();
        await reply(t.ascendNeedLevel(displayName, def.name, result.needLevel, result.currentLevel));
      } else if (result.status === 'max-ascension') {
        releaseCooldown();
        await reply(t.ascendMax(displayName, def.name));
      } else if (result.status === 'insufficient-funds') {
        releaseCooldown();
        await reply(
          t.ascendNotEnough(
            displayName,
            def.name,
            ascensionStars(result.nextAscension),
            result.price,
            result.coins,
            result.shortfall,
          ),
        );
      } else {
        const stars = ascensionStars(result.ascension);
        const tierLabel = formatPassiveTierLabel(getPassiveTier(def, active.level, result.ascension));
        console.log(`[hero] ${displayName}: возвышение ${active.heroId} -> ${stars} за ${result.price}`);
        await reply(t.ascendDone(displayName, def.name, stars, tierLabel, result.price, result.coinsAfter));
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
