<script setup lang="ts">
import type { ActiveHero } from '~/stores/heroes';
import { type ChatRole, resolveChatRole } from '~/utils/chat/chatRoles';
import { parseTwitchEmotes } from '~/utils/chat/parseTwitchEmotes';
import { getRankConfigByLevel } from '~/utils/chat/rankTitles';
import { attachHeroLabel, removeHero, spawnHero } from '~/utils/heroLane';

// Подпись над героем в теме Fox Glass: компактная табличка с тонкой рамкой цвета роли,
// спокойным титулом ранга под ником и диалоговым пузырём с хвостиком.
// Сам спрайт рисует Phaser, а эта подпись absolute (HeroAgent).
const props = defineProps<{ hero: ActiveHero }>();

const ROLE_BORDER: Record<ChatRole, string> = {
  broadcaster: 'rgba(251, 113, 133, 0.78)',
  bot: 'rgba(163, 230, 53, 0.72)',
  mod: 'rgba(74, 222, 128, 0.72)',
  vip: 'rgba(244, 114, 182, 0.72)',
  sub: 'rgba(192, 132, 252, 0.72)',
  follower: 'rgba(34, 211, 238, 0.64)',
  viewer: 'rgba(235, 204, 148, 0.44)',
};

const label = ref<HTMLElement | null>(null);
const generation = ref<number | null>(null);

const rank = computed(() => getRankConfigByLevel(props.hero.lvl, props.hero.isBroadcaster, props.hero.isBot));
const role = computed(() => resolveChatRole({ ...props.hero, isPermanentVip: false }));
const plateStyle = computed(() => ({
  borderColor: ROLE_BORDER[role.value],
}));

// Пузырь короткий: длинное сообщение закрыло бы героя и соседей
const MAX_MESSAGE_CHARS = 48;
const bubbleTokens = computed(() => {
  const message = props.hero.message;
  if (!message) return [];
  const chars = Array.from(message);
  const text = chars.length > MAX_MESSAGE_CHARS ? `${chars.slice(0, MAX_MESSAGE_CHARS).join('')}…` : message;
  return parseTwitchEmotes(text, props.hero.emotes ?? {});
});

const spawn = () => {
  generation.value = spawnHero(props.hero.userId, props.hero.heroId);
  if (label.value) attachHeroLabel(props.hero.userId, label.value);
};

onMounted(spawn);

// Список ключуется по userId, поэтому смена героя (`!use`) не размонтирует компонент, а только
// меняет проп. Мост различает героев по паре userId → heroId, и повторный spawn с другим героем
// заменяет спрайт, а с тем же ничего не делает.
watch(() => props.hero.heroId, spawn);

onBeforeUnmount(() => {
  if (generation.value !== null) removeHero(props.hero.userId, generation.value);
});
</script>

<template>
  <div
    ref="label"
    class="font-rubik absolute top-0 left-0 flex flex-col items-center will-change-transform"
  >
    <Transition name="bubble-fade">
      <div
        v-if="bubbleTokens.length"
        class="hero-bubble absolute bottom-full left-1/2 z-10 mb-2.5 w-max max-w-60 min-w-12 -translate-x-1/2 rounded-xl px-2.5 py-1.5 text-center text-[14px] leading-snug font-medium wrap-break-word"
      >
        <template
          v-for="(token, index) in bubbleTokens"
          :key="index"
        >
          <span v-if="token.type === 'text'">{{ token.content }}</span>
          <span
            v-else-if="token.type === 'link'"
            class="text-sky-700 underline decoration-sky-700/40"
          >{{ token.content }}</span>
          <TwitchEmote
            v-else
            :url="token.url"
            :name="token.name"
            :size="36"
          />
        </template>
        <span aria-hidden="true" class="hero-bubble-tail" />
      </div>
    </Transition>
    <div
      class="hero-plate mb-1 flex flex-col items-center rounded-lg border-2 px-2.5 py-1 leading-none"
      :style="plateStyle"
    >
      <span
        class="text-[16px] leading-tight font-semibold whitespace-nowrap"
        :style="{ color: hero.color }"
      >{{ hero.displayName }}</span>
      <span
        class="bg-clip-text text-[14px] leading-tight font-medium tracking-[0.04em] whitespace-nowrap text-transparent uppercase"
        :style="{ backgroundImage: rank.gradient }"
      >
        {{ rank.rankTitle }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.hero-plate {
  background: rgba(14, 16, 23, 0.94);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.65);
}

.hero-bubble {
  background: #f2e7d2;
  color: #181a22;
  border: 1px solid rgba(20, 23, 32, 0.24);
  box-shadow:
    0 6px 18px rgba(0, 0, 0, 0.44),
    inset 0 1px 0 rgba(255, 255, 255, 0.55);
}

.hero-bubble-tail {
  position: absolute;
  bottom: -5px;
  left: 50%;
  width: 9px;
  height: 9px;
  background: #f2e7d2;
  border-right: 1px solid rgba(20, 23, 32, 0.24);
  border-bottom: 1px solid rgba(20, 23, 32, 0.24);
  transform: translateX(-50%) rotate(45deg);
}
</style>
