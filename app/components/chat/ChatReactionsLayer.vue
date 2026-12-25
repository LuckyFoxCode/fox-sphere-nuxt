<script setup lang="ts">
// Слой плавного вылета Twitch-эмоутов по реакциям чата.
// Движение разделено на два независимых слоя (непрерывный подъём по Y + мягкая змейка по X),
// чтобы эмоуты и искры-угольки плыли вверх плавно, как огоньки от костра, без рывков.
import {
  REACTION_BURST_RANGE,
  REACTION_MAX_ACTIVE_EMOTES,
  REACTION_SOUND_COOLDOWN_MS,
  twitchEmoteUrl,
  type ReactionIntensity,
} from '#shared/reactions';
import { playReactionSound } from '~/utils/reactionSound';

const props = withDefaults(
  defineProps<{
    zone?: 'scene' | 'chatting';
    soundEnabled?: boolean;
    soundVolume?: number;
  }>(),
  {
    zone: 'scene',
    soundEnabled: true,
    soundVolume: 50,
  },
);

const MAX_ACTIVE_EMBERS = 36;

type FloatingEmote = {
  uid: number;
  url: string;
  name: string;
  sizePx: number;
  rightPx: number;
  bottomPx: number;
  risePx: number;
  arcPx: number;
  swayPx: number;
  tiltDeg: number;
  durationMs: number;
  swayPeriodMs: number;
  intensity: ReactionIntensity;
};

type EmberParticle = {
  uid: number;
  rightPx: number;
  bottomPx: number;
  risePx: number;
  swayPx: number;
  sizePx: number;
  durationMs: number;
  swayPeriodMs: number;
  tone: 'brass' | 'gold' | 'amber';
};

const store = useReactionsStore();
const items = ref<FloatingEmote[]>([]);
const embers = ref<EmberParticle[]>([]);

let nextUid = 1;
let lastSoundAt = 0;
const timers = new Set<ReturnType<typeof setTimeout>>();

const schedule = (fn: () => void, ms: number) => {
  const t = setTimeout(() => {
    timers.delete(t);
    fn();
  }, ms);
  timers.add(t);
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const randSign = () => (Math.random() < 0.5 ? -1 : 1);

const spawnEmber = (originRight: number, originBottom: number, intensity: ReactionIntensity) => {
  const uid = nextUid++;
  const dir = randSign();
  const sizePx = intensity === 3 ? randInt(5, 10) : randInt(4, 7);
  const durationMs = Math.round(rand(1700, 2600));
  const tones: readonly EmberParticle['tone'][] =
    intensity === 3 ? ['gold', 'amber', 'brass'] : ['brass', 'gold'];

  const next: EmberParticle = {
    uid,
    rightPx: Math.max(12, Math.round(originRight + rand(-42, 42))),
    bottomPx: Math.round(originBottom + rand(-12, 24)),
    risePx: Math.round(rand(260, intensity === 3 ? 560 : 420)),
    swayPx: Math.round(dir * rand(18, 52)),
    sizePx,
    durationMs,
    swayPeriodMs: Math.round(rand(950, 1450)),
    tone: tones[randInt(0, tones.length - 1)]!,
  };

  if (embers.value.length >= MAX_ACTIVE_EMBERS) {
    embers.value = [...embers.value.slice(embers.value.length - MAX_ACTIVE_EMBERS + 1), next];
  } else {
    embers.value = [...embers.value, next];
  }

  schedule(() => {
    embers.value = embers.value.filter((item) => item.uid !== uid);
  }, durationMs + 100);
};

const spawnOne = (url: string, name: string, intensity: ReactionIntensity) => {
  const baseSize = intensity === 3 ? 72 : intensity === 2 ? 62 : 52;
  const sizePx = Math.round(baseSize + rand(-3, 4));
  // На `chatting` рамка камеры 16:9 заканчивается на x=1368 (right=552px) и снизу на y=855 (bottom=225px):
  // пускаем эмоции вдоль правого края внутри камеры, не перекрывая ни центр лица, ни чат справа.
  const rightPx = props.zone === 'chatting' ? Math.round(rand(588, 748)) : Math.round(rand(40, 200));
  const bottomPx = props.zone === 'chatting' ? Math.round(rand(236, 262)) : Math.round(rand(172, 200));
  const risePx = props.zone === 'chatting' ? Math.round(rand(380, 500)) : Math.round(rand(460, 610));

  // Случайное направление: дуга уходит слегка влево или вправо + мягкая змейка по пути
  const dir = randSign();
  const arcPx = Math.round(dir * rand(14, intensity === 3 ? 64 : 42));
  const swayPx = Math.round(-dir * rand(12, 28));
  const tiltDeg = Math.round(dir * rand(6, 13));
  const durationMs = Math.round(rand(2600, 3200));
  const swayPeriodMs = Math.round(rand(1350, 1850));

  const uid = nextUid++;
  const next: FloatingEmote = {
    uid,
    url,
    name,
    sizePx,
    rightPx,
    bottomPx,
    risePx,
    arcPx,
    swayPx,
    tiltDeg,
    durationMs,
    swayPeriodMs,
    intensity,
  };

  if (items.value.length >= REACTION_MAX_ACTIVE_EMOTES) {
    items.value = [...items.value.slice(items.value.length - REACTION_MAX_ACTIVE_EMOTES + 1), next];
  } else {
    items.value = [...items.value, next];
  }

  schedule(() => {
    items.value = items.value.filter((item) => item.uid !== uid);
  }, durationMs + 120);

  // Живые искорки-угольки вокруг и следом за эмоутом на 2-м и 3-м уровнях
  const embersPerEmote = intensity === 3 ? 3 : intensity === 2 ? 2 : 0;
  for (let i = 0; i < embersPerEmote; i += 1) {
    const delay = Math.round(i * 120 + rand(0, 90));
    schedule(() => spawnEmber(rightPx + sizePx * 0.3, bottomPx, intensity), delay);
  }
};

watch(
  () => store.seq,
  () => {
    const payload = store.latest;
    if (!payload) return;

    const url = twitchEmoteUrl(payload.emoteId);
    const [minBurst, maxBurst] = REACTION_BURST_RANGE[payload.intensity];
    const count = randInt(minBurst, maxBurst);

    for (let i = 0; i < count; i += 1) {
      const staggerMs = i === 0 ? 0 : Math.round(i * 125 + rand(0, 55));
      if (staggerMs === 0) {
        spawnOne(url, payload.emoteName, payload.intensity);
      } else {
        schedule(() => spawnOne(url, payload.emoteName, payload.intensity), staggerMs);
      }
    }

    // Звук играет только со 2-го уровня накала и с жёстким кулдауном, чтобы одиночки не спамили.
    // Для тестовых событий из /dev/events (dev-reaction-*) кулдаун короткий, чтобы удобно слушать все группы подряд.
    if (payload.intensity >= 2 && props.soundEnabled) {
      const now = Date.now();
      const cooldownMs = payload.id.startsWith('dev-reaction-') ? 150 : REACTION_SOUND_COOLDOWN_MS;
      if (now - lastSoundAt >= cooldownMs) {
        lastSoundAt = now;
        playReactionSound(payload.category, payload.intensity, props.soundVolume);
      }
    }
  },
);

onBeforeUnmount(() => {
  for (const t of timers) clearTimeout(t);
  timers.clear();
});
</script>

<template>
  <div
    aria-hidden="true"
    class="pointer-events-none absolute inset-0 z-[15] overflow-hidden"
  >
    <!-- Искры-угольки: независимые светящиеся частицы, поднимающиеся волнистым потоком -->
    <div
      v-for="ember in embers"
      :key="ember.uid"
      class="ember-rise absolute will-change-transform"
      :style="{
        right: `${ember.rightPx}px`,
        bottom: `${ember.bottomPx}px`,
        '--rise': `${-ember.risePx}px`,
        '--dur': `${ember.durationMs}ms`,
      }"
    >
      <div
        class="ember-sway will-change-transform"
        :style="{
          '--sway': `${ember.swayPx}px`,
          '--sway-dur': `${ember.swayPeriodMs}ms`,
        }"
      >
        <span
          class="ember-dot block rounded-full"
          :class="`ember-${ember.tone}`"
          :style="{
            width: `${ember.sizePx}px`,
            height: `${ember.sizePx}px`,
            '--dur': `${ember.durationMs}ms`,
          }"
        />
      </div>
    </div>

    <!-- Эмоуты: внешний слой плавно несёт вверх по дуге, внутренний — мягкая змейка + наклон -->
    <div
      v-for="item in items"
      :key="item.uid"
      class="emote-rise absolute will-change-transform"
      :style="{
        right: `${item.rightPx}px`,
        bottom: `${item.bottomPx}px`,
        '--rise': `${-item.risePx}px`,
        '--arc': `${item.arcPx}px`,
        '--dur': `${item.durationMs}ms`,
      }"
    >
      <div
        class="emote-sway will-change-transform"
        :style="{
          '--sway': `${item.swayPx}px`,
          '--tilt': `${item.tiltDeg}deg`,
          '--sway-dur': `${item.swayPeriodMs}ms`,
        }"
      >
        <img
          :src="item.url"
          :alt="item.name"
          class="emote-pop fox-emote-pop block select-none object-contain"
          :class="item.intensity === 3 ? 'reaction-glow-strong' : item.intensity === 2 ? 'reaction-glow-mid' : ''"
          :style="{ width: `${item.sizePx}px`, height: `${item.sizePx}px`, '--dur': `${item.durationMs}ms` }"
          decoding="async"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Непрерывный плавный подъём без промежуточных остановок */
.emote-rise {
  animation: emote-rise var(--dur, 2900ms) cubic-bezier(0.2, 0.55, 0.35, 1) forwards;
}

.emote-sway {
  animation: emote-sway var(--sway-dur, 1600ms) ease-in-out infinite alternate;
}

.emote-pop {
  animation: emote-fade var(--dur, 2900ms) linear forwards;
}

.reaction-glow-mid {
  filter: drop-shadow(0 0 10px rgba(230, 181, 102, 0.55)) drop-shadow(0 3px 8px rgba(0, 0, 0, 0.55));
}

.reaction-glow-strong {
  filter: drop-shadow(0 0 16px rgba(255, 200, 110, 0.82)) drop-shadow(0 0 6px rgba(255, 159, 67, 0.65))
    drop-shadow(0 4px 10px rgba(0, 0, 0, 0.65));
}

/* Живые искорки-угольки */
.ember-rise {
  animation: ember-rise var(--dur, 2100ms) cubic-bezier(0.18, 0.5, 0.35, 1) forwards;
}

.ember-sway {
  animation: ember-sway var(--sway-dur, 1200ms) ease-in-out infinite alternate;
}

.ember-dot {
  animation: ember-fade var(--dur, 2100ms) linear forwards;
}

.ember-brass {
  background: radial-gradient(circle, #fff3d1 0%, #e6b566 65%, rgba(230, 181, 102, 0) 100%);
  box-shadow: 0 0 8px rgba(230, 181, 102, 0.85);
}

.ember-gold {
  background: radial-gradient(circle, #ffffff 0%, #fae4b4 55%, rgba(250, 228, 180, 0) 100%);
  box-shadow: 0 0 12px rgba(250, 228, 180, 0.95);
}

.ember-amber {
  background: radial-gradient(circle, #fff0c2 0%, #ff9f43 60%, rgba(255, 159, 67, 0) 100%);
  box-shadow: 0 0 12px rgba(255, 159, 67, 0.9);
}

@keyframes emote-rise {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(var(--arc, 24px), var(--rise, -520px), 0);
  }
}

@keyframes emote-sway {
  from {
    transform: translate3d(0, 0, 0) rotate(calc(var(--tilt, 8deg) * -0.5));
  }
  to {
    transform: translate3d(var(--sway, 20px), 0, 0) rotate(var(--tilt, 8deg));
  }
}

@keyframes emote-fade {
  0% {
    opacity: 0;
    transform: scale(0.55);
  }
  12% {
    opacity: 1;
    transform: scale(1.06);
  }
  22% {
    opacity: 1;
    transform: scale(1);
  }
  74% {
    opacity: 0.96;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0.84);
  }
}

@keyframes ember-rise {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(0, var(--rise, -380px), 0);
  }
}

@keyframes ember-fade {
  0% {
    opacity: 0;
    transform: scale(0.5);
  }
  15% {
    opacity: 1;
    transform: scale(1);
  }
  75% {
    opacity: 0.85;
    transform: scale(0.8);
  }
  100% {
    opacity: 0;
    transform: scale(0.2);
  }
}

@keyframes ember-sway {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(var(--sway, 24px), 0, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .emote-rise,
  .emote-sway,
  .ember-rise,
  .ember-sway {
    animation: none;
  }
  .emote-pop {
    animation: emote-fade-reduced 1600ms ease-out forwards;
  }
}

@keyframes emote-fade-reduced {
  0% {
    opacity: 0;
    transform: scale(0.92);
  }
  20% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0.96);
  }
}
</style>
