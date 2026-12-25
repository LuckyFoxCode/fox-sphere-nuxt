<script setup lang="ts">
import type { ActiveSeason } from '#shared/seasons';
import type { ActiveHero } from '~/stores/heroes';
import { type ChatRole, resolveChatRole } from '~/utils/chat/chatRoles';
import { ensureReadableNickColor } from '~/utils/chat/nickColor';
import { parseTwitchEmotes } from '~/utils/chat/parseTwitchEmotes';
import { getRankConfigByLevel } from '~/utils/chat/rankTitles';
import { attachHeroLabel, removeHero, spawnHero } from '~/utils/heroLane';

// Подпись над героем в теме Fox Glass: компактная табличка с тонкой рамкой цвета роли,
// спокойным титулом ранга под ником и тёмным стеклянным диалоговым пузырём с хвостиком.
// Сам спрайт рисует Phaser, а эта подпись absolute (HeroAgent).
const props = defineProps<{
  hero: ActiveHero;
  /** Переопределение сезонной темы для превью (/dev/seasons); без пропа берётся активная тема */
  season?: ActiveSeason | null;
}>();

const seasons = useSeasons();
const activeSeason = computed<ActiveSeason | null>(() =>
  props.season !== undefined ? props.season : seasons.primary(),
);

// Дополнительные классы при активной сезонной теме: верхний отступ под декор и минимальная ширина,
// чтобы на коротких сообщениях (например «1») огоньки/вымпелы/сердечки не выходили за край облачка.
// Когда сезонная тема выключена или вне окна дат — облачко сжимается до обычных min-w-12.
const bubbleSeasonClasses = computed(() => {
  const s = activeSeason.value;
  if (!s) return null;
  const width = s.intensity === 'full' ? 'min-w-[88px]' : 'min-w-16';
  const padding =
    s.id === 'christmas' && s.intensity === 'full'
      ? 'pt-[22px]'
      : s.id === 'birthday'
        ? 'pt-3.5'
        : 'pt-2.5';
  return [`hero-bubble--${s.id}`, width, padding];
});

const ROLE_BORDER: Record<ChatRole, string> = {
  broadcaster: 'rgba(225, 91, 118, 0.72)',
  bot: 'rgba(163, 207, 90, 0.68)',
  mod: 'rgba(78, 201, 134, 0.68)',
  vip: 'rgba(232, 121, 180, 0.68)',
  sub: 'rgba(182, 137, 242, 0.68)',
  follower: 'rgba(71, 191, 212, 0.6)',
  viewer: 'rgba(235, 204, 148, 0.36)',
};

const label = ref<HTMLElement | null>(null);
const generation = ref<number | null>(null);

const nickColor = computed(() => ensureReadableNickColor(props.hero.color));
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
  generation.value = spawnHero(props.hero.userId, props.hero.skin);
  if (label.value) attachHeroLabel(props.hero.userId, label.value);
};

onMounted(spawn);

// Список ключуется по userId, поэтому смена героя или скина (`!use`) не размонтирует компонент, а только
// меняет проп. Мост различает героев по паре userId → skin, и повторный spawn с другим скином
// заменяет спрайт, а с тем же ничего не делает.
watch(() => props.hero.skin, spawn);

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
        :class="bubbleSeasonClasses"
      >
        <SeasonAccentCap
          v-if="activeSeason"
          :season="activeSeason.id"
          :intensity="activeSeason.intensity"
          variant="bubble"
        />
        <template
          v-for="(token, index) in bubbleTokens"
          :key="index"
        >
          <span v-if="token.type === 'text'">{{ token.content }}</span>
          <span
            v-else-if="token.type === 'link'"
            class="text-sky-300 underline decoration-sky-300/45"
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
      class="hero-plate mb-1 flex flex-col items-center rounded-lg border px-2.5 py-1 leading-none"
      :style="plateStyle"
    >
      <span
        class="text-[15.5px] leading-tight font-semibold whitespace-nowrap"
        :style="{ color: nickColor }"
      >{{ hero.displayName }}</span>
      <span
        class="bg-clip-text text-[12px] leading-tight font-semibold tracking-[0.06em] whitespace-nowrap text-transparent uppercase"
        :style="{ backgroundImage: rank.gradient }"
      >
        {{ rank.rankTitle }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.hero-plate {
  background: linear-gradient(180deg, rgba(24, 27, 38, 0.95) 0%, rgba(12, 14, 20, 0.96) 100%);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.7),
    0 5px 14px rgba(0, 0, 0, 0.58);
}

.hero-bubble {
  background: linear-gradient(180deg, rgba(24, 27, 38, 0.95) 0%, rgba(13, 15, 22, 0.96) 100%);
  color: #f3f4f8;
  border: 1px solid rgba(235, 204, 148, 0.34);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 rgba(255, 246, 228, 0.14),
    0 8px 20px rgba(0, 0, 0, 0.48);
}

.hero-bubble--christmas {
  border-color: rgba(214, 232, 248, 0.46);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 rgba(232, 244, 255, 0.24),
    0 8px 20px rgba(0, 0, 0, 0.48);
}

.hero-bubble--valentine {
  border-color: rgba(232, 121, 168, 0.46);
}

.hero-bubble--affiliate,
.hero-bubble--birthday {
  border-color: rgba(235, 204, 148, 0.5);
}

.hero-bubble-tail {
  position: absolute;
  bottom: -5px;
  left: 50%;
  width: 9px;
  height: 9px;
  background: rgba(13, 15, 22, 0.96);
  border-right: 1px solid rgba(235, 204, 148, 0.34);
  border-bottom: 1px solid rgba(235, 204, 148, 0.34);
  transform: translateX(-50%) rotate(45deg);
}
</style>
