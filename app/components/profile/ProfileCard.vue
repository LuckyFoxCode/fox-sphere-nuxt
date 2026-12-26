<script setup lang="ts">
// Карточка из !profile в теме Fox Glass: тёмная RPG-карточка с цветным акцентом роли в шапке и рамке,
// медальон ранга, портрет героя, полосы XP и сетка статов/достижений.
// Цвета роли и титул считаются теми же функциями, что в чате, чтобы карточка не называла роль,
// которой нет у сообщения.
import {
  ACHIEVEMENT_CATEGORIES,
  achievementArtPath,
  findCategory,
  PROFILE_BADGE_SLOTS,
} from '#shared/achievements';
import { ascensionStars, getHeroById, getHeroStats, type HeroRole, type HeroStats } from '#shared/heroes';
import {
  formatPassiveTierLabel,
  getPassiveTier,
  PASSIVE_COMBAT_1V1,
  PASSIVE_NON_COMBAT,
  ROLE_PASSIVES,
  tierIndex,
  type PassiveTier,
} from '#shared/passives';
import { heroXpToNext, TOWER_CONQUEROR_TITLE } from '#shared/tower';
import type { ProfileShowPayload } from '#shared/events';
import type { Component } from 'vue';
import { CHAT_ROLE_STYLES, resolveChatRole, type ChatRole } from '~/utils/chat/chatRoles';
import { ensureReadableNickColor } from '~/utils/chat/nickColor';
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';
import IconBoot from '~/components/icons/IconBoot.vue';
import IconHeartPlus from '~/components/icons/IconHeartPlus.vue';
import IconShield from '~/components/icons/IconShield.vue';
import IconSword from '~/components/icons/IconSword.vue';
import { buildHeroPortraitStyle } from '~/utils/heroPortrait';

const props = defineProps<{ profile: ProfileShowPayload }>();

/** `earned` считает ачивки, а не ступени: по одной на категорию, где взята хотя бы первая ступень. Поэтому и всего их столько, сколько категорий. */
const ACHIEVEMENT_TOTAL = ACHIEVEMENT_CATEGORIES.length;

/** Для стримера титул `GAME MASTER` важнее уровня: так же, как в чате. */
const rank = computed(() => getRankConfigByLevel(props.profile.lvl, props.profile.isBroadcaster));
const rankBadge = computed(() => RANK_BADGES[Math.min(rank.value.tier, MAX_ICON_TIER)]);

/** Одна роль на карточку, по таблице чата. Бот не может вызвать команду сам, поэтому `isBot` всегда false. */
const role = computed<ChatRole>(() =>
  resolveChatRole({
    isBroadcaster: props.profile.isBroadcaster,
    isBot: false,
    isMod: props.profile.isMod,
    isVip: props.profile.isVip,
    isPermanentVip: props.profile.isPermanentVip,
    isSubscriber: props.profile.isSubscriber,
    isFollower: props.profile.isFollower,
  }),
);

const ROLE_ACCENT: Record<ChatRole, { border: string; headerBg: string }> = {
  broadcaster: {
    border: 'rgba(251, 113, 133, 0.72)',
    headerBg: 'linear-gradient(90deg, rgba(159, 18, 57, 0.85) 0%, rgba(136, 19, 55, 0.55) 60%, rgba(14, 16, 23, 0.9) 100%)',
  },
  bot: {
    border: 'rgba(163, 230, 53, 0.68)',
    headerBg: 'linear-gradient(90deg, rgba(63, 98, 18, 0.85) 0%, rgba(54, 83, 20, 0.55) 60%, rgba(14, 16, 23, 0.9) 100%)',
  },
  mod: {
    border: 'rgba(74, 222, 128, 0.68)',
    headerBg: 'linear-gradient(90deg, rgba(22, 101, 52, 0.85) 0%, rgba(20, 83, 45, 0.55) 60%, rgba(14, 16, 23, 0.9) 100%)',
  },
  vip: {
    border: 'rgba(244, 114, 182, 0.68)',
    headerBg: 'linear-gradient(90deg, rgba(157, 23, 77, 0.85) 0%, rgba(131, 24, 67, 0.55) 60%, rgba(14, 16, 23, 0.9) 100%)',
  },
  sub: {
    border: 'rgba(192, 132, 252, 0.68)',
    headerBg: 'linear-gradient(90deg, rgba(107, 33, 168, 0.85) 0%, rgba(88, 28, 135, 0.55) 60%, rgba(14, 16, 23, 0.9) 100%)',
  },
  follower: {
    border: 'rgba(34, 211, 238, 0.6)',
    headerBg: 'linear-gradient(90deg, rgba(21, 94, 117, 0.82) 0%, rgba(22, 78, 99, 0.52) 60%, rgba(14, 16, 23, 0.9) 100%)',
  },
  viewer: {
    border: 'rgba(235, 204, 148, 0.44)',
    headerBg: 'linear-gradient(90deg, rgba(39, 39, 46, 0.9) 0%, rgba(20, 23, 32, 0.9) 100%)',
  },
};
const roleAccent = computed(() => ROLE_ACCENT[role.value]);

const nickColor = computed(() => ensureReadableNickColor(props.profile.color));
const hero = computed(() => (props.profile.heroId ? getHeroById(props.profile.heroId) : null));
const heroAscension = computed(() => props.profile.heroAscension ?? 0);
const heroStars = computed(() => ascensionStars(heroAscension.value));
const portraitStyle = computed(() =>
  props.profile.heroId ? buildHeroPortraitStyle(props.profile.heroId, props.profile.heroSkin) : {},
);

/**
 * Четыре стата героя: знак стата и число. На тёмной карточке иконки светлые (шейд 300), как в LevelUpCard.
 * Размер оптический: щит нарисован на сетке 24, остальные на 512.
 */
const HERO_STAT_LABELS = [
  { key: 'health', label: 'hp', icon: IconHeartPlus, iconClass: 'size-4.5 text-rose-300' },
  { key: 'attack', label: 'atk', icon: IconSword, iconClass: 'size-4.5 text-orange-300' },
  { key: 'defense', label: 'def', icon: IconShield, iconClass: 'size-5 text-sky-300' },
  { key: 'speed', label: 'spd', icon: IconBoot, iconClass: 'size-4.5 text-emerald-300' },
] as const satisfies readonly { key: keyof HeroStats; label: string; icon: Component | string; iconClass: string }[];

/** Статы на том уровне и возвышении, что у зрителя, а не базовые из магазина; дробные округляются. */
const heroStats = computed(() => {
  const stats = hero.value ? getHeroStats(hero.value.id, props.profile.heroLevel ?? 1, heroAscension.value) : null;
  return HERO_STAT_LABELS.map((stat) => ({
    ...stat,
    value: stats ? `${Math.round(stats[stat.key] * 10) / 10}` : '—',
  }));
});

const shortCombatTag = (role: HeroRole, tier: PassiveTier): string => {
  const idx = tierIndex(tier);
  if (role === 'tank') return `Thorns ${Math.round(PASSIVE_COMBAT_1V1.tank.thornsReflect[idx] * 100)}%`;
  if (role === 'assassin') return `Crit ${Math.round(PASSIVE_COMBAT_1V1.assassin.critChance[idx] * 100)}%`;
  if (role === 'fighter') return `Fury +${Math.round(PASSIVE_COMBAT_1V1.fighter.maxFuryBonus[idx] * 100)}%`;
  if (role === 'mage') return `Pierce ${Math.round(PASSIVE_COMBAT_1V1.mage.armorPierce[idx] * 100)}%`;
  return `Double ${Math.round(PASSIVE_COMBAT_1V1.ranger.doubleChance[idx] * 100)}%`;
};

const shortBonusTag = (role: HeroRole): string => {
  if (role === 'tank') return `+${PASSIVE_NON_COMBAT.tank.percent}% battle coins`;
  if (role === 'assassin') return `+${PASSIVE_NON_COMBAT.assassin.percent}% spin coins`;
  if (role === 'fighter') return `+${PASSIVE_NON_COMBAT.fighter.percent}% hero XP`;
  if (role === 'mage') return `+${Math.round(PASSIVE_NON_COMBAT.mage.chatChance * 100)}% chat XP`;
  return `+${PASSIVE_NON_COMBAT.ranger.percent}% fishing`;
};

const heroPassive = computed(() => {
  if (!hero.value) return null;
  const tier = getPassiveTier(hero.value, props.profile.heroLevel ?? 1, heroAscension.value);
  const meta = ROLE_PASSIVES[hero.value.role];
  return {
    name: meta.name.en,
    role: hero.value.role,
    tier: hero.value.evolutions?.length || tier > 1 ? formatPassiveTierLabel(tier) : null,
    combat: shortCombatTag(hero.value.role, tier),
    bonus: shortBonusTag(hero.value.role),
  };
});

/** Полоса — один уровень: `xp`, `startXp` и `maxXp` накопительные, заливка — пройденная часть между порогами. */
const xpProgress = computed(() => {
  const range = props.profile.maxXp - props.profile.startXp;
  if (range <= 0) return 0;
  const percentage = ((props.profile.xp - props.profile.startXp) / range) * 100;
  return Math.min(Math.max(percentage, 0), 100);
});

const formatNumber = (value: number): string => value.toLocaleString('en-US');

/** Опыт героя до следующего уровня; на потолке уровня полоса полная и подписана max. */
const heroXp = computed(() => {
  if (!hero.value) return null;
  const level = props.profile.heroLevel ?? 1;
  if (level >= hero.value.maxLevel) return { figures: 'max', progress: 100 };
  const need = heroXpToNext(level);
  const have = Math.min(props.profile.heroXp ?? 0, need);
  return { figures: `${formatNumber(have)} / ${formatNumber(need)}`, progress: (have / need) * 100 };
});
const xpFigures = computed(() => `${formatNumber(props.profile.xp)} / ${formatNumber(props.profile.maxXp)}`);

const numbers = computed(() => [
  { key: 'coins', label: 'coins', value: formatNumber(props.profile.coins), valueClass: 'text-glass-brass-text' },
  { key: 'best-streak', label: 'best streak', value: `${props.profile.bestStreak ?? '—'}`, valueClass: 'text-white' },
  { key: 'golden', label: 'golden', value: `${props.profile.goldenBeers}`, valueClass: 'text-glass-brass-soft' },
]);

/**
 * Все флаги зрителя, а не одна роль: у `founder` и `lucky vip` своей роли в чате нет. Чип роли, которой
 * окрашена карточка, берёт классы чипа из чата и остаётся единственным тёмным; остальные нейтральные.
 */
const ROLE_FLAGS: readonly {
  key: string;
  label: string;
  /** Цвет чипа: тёмная плашка с цветным контуром, как чипы ролей в чате. */
  classes: string;
  has: (profile: ProfileShowPayload) => boolean;
}[] = [
  { key: 'founder', label: 'founder', classes: 'border-amber-500 bg-amber-950 text-amber-300', has: (profile) => profile.isFounder },
  { key: 'mod', label: 'mod', classes: CHAT_ROLE_STYLES.mod.chip, has: (profile) => profile.isMod },
  { key: 'vip', label: 'vip', classes: CHAT_ROLE_STYLES.vip.chip, has: (profile) => profile.isVip || (profile.isPermanentVip && !profile.isLuckyVip) },
  { key: 'lucky-vip', label: 'lucky vip', classes: 'border-orange-500 bg-orange-950 text-orange-300', has: (profile) => profile.isLuckyVip },
  { key: 'sub', label: 'sub', classes: CHAT_ROLE_STYLES.sub.chip, has: (profile) => profile.isSubscriber },
  { key: 'follower', label: 'follower', classes: CHAT_ROLE_STYLES.follower.chip, has: (profile) => profile.isFollower },
];
const roleFlags = computed(() => ROLE_FLAGS.filter((flag) => flag.has(props.profile)));

/** Четыре самых редких значка слева направо, дальше пустые пунктирные ячейки: ряд не короче четырёх. */
const achievementSlots = computed(() =>
  Array.from({ length: PROFILE_BADGE_SLOTS }, (_, index) => {
    const badge = props.profile.badges[index];
    const category = badge ? findCategory(badge.category) : undefined;
    if (!badge || !category) return null;
    return { ...badge, title: category.title, art: achievementArtPath(category, badge.level) };
  }),
);
</script>

<template>
  <GlassFrame
    corners
    surface="strong"
    class="w-[432px] overflow-hidden rounded-2xl"
    :style="{ borderColor: roleAccent.border }"
  >
    <div
      class="flex items-center gap-x-2.5 border-b px-3 py-2"
      :style="{ background: roleAccent.headerBg, borderColor: 'var(--glass-divider)' }"
    >
      <component
        :is="rankBadge"
        class="size-12 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
      />

      <span class="min-w-0 flex-1">
        <span class="inline-block max-w-full truncate rounded-lg border border-white/10 bg-zinc-950/60 px-2.5 py-1 align-middle">
          <span
            class="bg-clip-text text-[15px] leading-none font-extrabold tracking-widest text-transparent uppercase"
            :style="{ backgroundImage: rank.gradient }"
          >
            {{ rank.rankTitle }}
          </span>
        </span>
      </span>

      <div class="fox-medallion-ring flex size-13 shrink-0 items-center justify-center rounded-full">
        <LevelBadge
          :level="profile.lvl"
          :is-broadcaster="profile.isBroadcaster"
          :size="46"
        />
      </div>
    </div>

    <div class="flex flex-col gap-y-3 px-3.5 pt-3.5 pb-4">
      <div class="flex gap-x-4">
        <div
          class="size-36 shrink-0 overflow-hidden rounded-full border-2 bg-zinc-950/65 shadow-[0_8px_22px_rgba(0,0,0,0.55)]"
          :style="{ borderColor: roleAccent.border }"
        >
          <div
            v-if="profile.heroId"
            class="size-full"
            :style="portraitStyle"
            role="img"
            :aria-label="hero?.name"
          />
          <div
            v-else
            class="flex size-full flex-col items-center justify-center text-zinc-400"
          >
            <span class="text-[9px] font-bold tracking-[0.2em] uppercase opacity-70">hero</span>
            <span class="text-xs font-bold">none</span>
          </div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-y-1.5 pt-1">
          <span
            class="fox-text-shadow truncate text-xl leading-tight font-bold"
            :style="{ color: nickColor }"
          >
            {{ profile.displayName }}
          </span>

          <div
            v-if="profile.towerConqueror"
            class="truncate text-[12.5px] leading-none font-semibold tracking-[0.06em] text-amber-300 uppercase"
          >
            👑 {{ TOWER_CONQUEROR_TITLE }}
          </div>

          <div
            v-if="profile.duel && (profile.duel.title || profile.duel.wins > 0)"
            class="truncate text-[12.5px] leading-none font-semibold tracking-[0.06em] text-glass-brass-soft uppercase"
          >
            ⚔ {{ profile.duel.title ?? 'Duels' }} · {{ profile.duel.wins }} wins
          </div>

          <div
            v-if="roleFlags.length > 0"
            class="flex flex-wrap gap-1"
          >
            <span
              v-for="flag in roleFlags"
              :key="flag.key"
              class="rounded-md border px-1.5 py-0.5 text-[10.5px] leading-none font-bold tracking-[0.08em] uppercase"
              :class="flag.classes"
            >
              {{ flag.label }}
            </span>
          </div>

          <div class="mt-auto flex flex-col gap-y-1.5 rounded-lg bg-white/[0.045] px-3 py-2">
            <div class="flex items-baseline justify-between gap-x-2">
              <span class="flex min-w-0 items-baseline gap-1.5">
                <span class="truncate text-xl leading-none font-bold text-white">{{ hero?.name ?? 'No hero yet' }}</span>
                <span
                  v-if="heroStars"
                  class="shrink-0 text-base leading-none font-bold text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]"
                >{{ heroStars }}</span>
              </span>
              <span
                v-if="hero"
                class="fox-mono shrink-0 text-[13px] leading-none font-semibold tracking-[0.06em] text-glass-brass-soft uppercase"
              >
                lvl {{ profile.heroLevel ?? 1 }}
              </span>
            </div>
            <template v-if="heroXp">
              <div
                class="h-1.5 w-full overflow-hidden rounded-full bg-white/12"
                role="progressbar"
                :aria-valuenow="Math.round(heroXp.progress)"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-label="`${hero?.name} xp`"
              >
                <div
                  class="fox-xp-bar fox-xp-fill h-full rounded-full"
                  :style="{ width: `${heroXp.progress}%` }"
                />
              </div>
              <span class="fox-mono text-xs leading-none font-medium text-zinc-300/90">hero xp {{ heroXp.figures }}</span>
            </template>
          </div>
        </div>
      </div>

      <div class="fox-row-rise flex flex-col gap-y-1.5" style="animation-delay: 80ms">
        <div class="flex items-baseline justify-between">
          <span class="flex items-center gap-x-1 text-[11px] font-bold tracking-[0.16em] text-zinc-300 uppercase">
            <IconLightning
              aria-hidden="true"
              class="size-3.5 text-glass-brass"
            />
            xp
          </span>
          <span class="fox-mono text-xs leading-none font-semibold text-glass-brass-soft">{{ xpFigures }}</span>
        </div>

        <div
          class="h-2 w-full overflow-hidden rounded-full bg-white/12"
          role="progressbar"
          :aria-valuenow="Math.round(xpProgress)"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`${profile.displayName} xp`"
        >
          <div
            class="fox-xp-bar fox-xp-fill h-full rounded-full"
            :style="{ width: `${xpProgress}%` }"
          />
        </div>
      </div>

      <div class="fox-row-rise grid grid-cols-4 gap-2" style="animation-delay: 130ms">
        <div
          v-for="stat in heroStats"
          :key="stat.key"
          :data-stat="stat.key"
          class="flex items-center justify-between gap-x-1 rounded-lg bg-white/[0.045] px-2.5 py-2"
        >
          <component
            :is="stat.icon"
            aria-hidden="true"
            class="shrink-0"
            :class="stat.iconClass"
          />
          <div class="flex flex-col items-end gap-y-0.5">
            <span class="text-[11px] leading-none font-semibold tracking-[0.12em] text-zinc-400 uppercase">{{ stat.label }}</span>
            <span class="fox-mono text-base leading-none font-bold text-white">{{ stat.value }}</span>
          </div>
        </div>
      </div>

      <div
        v-if="heroPassive"
        class="fox-row-rise my-1 flex flex-col gap-y-2 rounded-xl border border-amber-200/18 bg-white/[0.05] px-3 py-2.5"
        style="animation-delay: 150ms"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold tracking-[0.12em] text-glass-brass-text uppercase">
            ✦ {{ heroPassive.name }}<template v-if="heroPassive.tier"> · {{ heroPassive.tier }}</template>
          </span>
          <span class="rounded-md border border-white/12 bg-zinc-950/55 px-1.5 py-0.5 text-[10.5px] leading-none font-bold tracking-[0.1em] text-zinc-300 uppercase">
            {{ heroPassive.role }}
          </span>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div class="flex items-center gap-1.5 rounded-lg bg-zinc-950/45 px-2.5 py-1.5 text-[13px] leading-none font-semibold text-zinc-100">
            <span aria-hidden="true" class="shrink-0 text-glass-brass-soft">⚔</span>
            <span class="truncate">{{ heroPassive.combat }}</span>
          </div>
          <div class="flex items-center gap-1.5 rounded-lg bg-zinc-950/45 px-2.5 py-1.5 text-[13px] leading-none font-semibold text-emerald-200">
            <span aria-hidden="true" class="shrink-0 text-emerald-300">★</span>
            <span class="truncate">{{ heroPassive.bonus }}</span>
          </div>
        </div>
      </div>

      <div
        class="fox-row-rise grid grid-cols-3 gap-2 border-t pt-3"
        style="animation-delay: 175ms; border-color: var(--glass-divider)"
      >
        <div
          v-for="stat in numbers"
          :key="stat.key"
          class="flex flex-col items-center gap-y-1 rounded-lg bg-white/[0.045] py-2"
        >
          <span class="text-[11px] leading-none font-semibold tracking-[0.12em] text-zinc-400 uppercase">{{ stat.label }}</span>
          <span class="fox-mono text-base leading-none font-bold" :class="stat.valueClass">{{ stat.value }}</span>
        </div>
      </div>

      <div class="fox-row-rise flex flex-col gap-y-1.5" style="animation-delay: 220ms">
        <span class="flex items-center justify-between">
          <span class="text-xs font-bold tracking-[0.15em] text-zinc-300 uppercase">achievements</span>
          <span class="fox-mono rounded-md bg-white/[0.06] px-2 py-0.5 text-xs leading-none font-bold text-glass-brass-text">
            {{ profile.earned }} / {{ ACHIEVEMENT_TOTAL }}
          </span>
        </span>

        <div class="grid grid-cols-4 gap-2">
          <div
            v-for="(slot, index) in achievementSlots"
            :key="slot ? slot.category : `empty-${index}`"
            class="flex aspect-square items-center justify-center rounded-lg"
            :class="slot ? 'bg-white/[0.055] p-1' : 'border border-dashed border-white/12 bg-white/[0.02]'"
          >
            <template v-if="slot">
              <img
                v-if="slot.art"
                :src="slot.art"
                :alt="slot.title"
                class="size-full object-contain"
                draggable="false"
              />
              <AchievementIcon
                v-else
                :category="slot.category"
                :rarity="slot.rarity"
                class="size-full"
              />
            </template>
          </div>
        </div>
      </div>
    </div>
  </GlassFrame>
</template>
