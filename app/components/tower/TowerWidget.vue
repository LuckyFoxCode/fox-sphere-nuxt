<script setup lang="ts">
import type Phaser from 'phaser';
import type { TowerScene } from '~/phaser/TowerScene';
import { ARENA_HEIGHT, ARENA_WIDTH } from '~/phaser/TowerScene';
import { formatHeroNameWithAscension } from '#shared/heroes';
import { isBossFloor } from '#shared/tower';

// Арена башни: справа внизу, над полосой героев (bottom-64, 256 px: ник, титул и облачко над ходящим героем
// занимают до ~230 px от низа), чтобы они проходили под ней и не перекрывались.
// Бой считает бот, здесь он только проигрывается. Появляется на время боя, потом прячется.
// Phaser грузится динамически: он трогает window и canvas, и на сервере его импорт упал бы.
const tower = useTowerStore();
const overlayScale = useOverlayScale();
const host = ref<HTMLElement | null>(null);
let game: Phaser.Game | null = null;
let scene: TowerScene | null = null;
let disposed = false;

watch(overlayScale, (value) => {
  scene?.setRenderScale(value);
});

const heroHp = ref(0);
const helperHp = ref(0);
const enemyHp = ref(0);
const result = ref<'conquer' | 'win' | 'lose' | null>(null);
// Пока листы грузятся в первый раз, карточка уже на экране, и этот флаг не даёт показать пустую арену
const visible = ref(false);

const fight = computed(() => tower.current);
const showConquerConfetti = computed(() => result.value === 'conquer');

// 64 ярких конфетти-ленточки поверх всего экрана оверлея при первом покорении 100-го этажа
const CONFETTI_COLORS = ['#ffd166', '#f59e0b', '#2dd4bf', '#f472b6', '#c084fc', '#fef3c7', '#38bdf8'] as const;
const CONFETTI_PIECES = Array.from({ length: 64 }, (_, i) => {
  const left = ((i * 37 + 11) % 98) + 1;
  const delay = ((i * 19) % 14) * 90;
  const duration = 2200 + ((i * 29) % 15) * 110;
  const drift = ((i * 43) % 180) - 90;
  const width = 10 + (i % 4) * 3;
  const height = 6 + (i % 3) * 3;
  const spin = (i % 2 === 0 ? 1 : -1) * (360 + (i % 5) * 120);
  return {
    id: i,
    style: {
      left: `${left}%`,
      width: `${width}px`,
      height: `${height}px`,
      backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      animationDelay: `${delay}ms`,
      animationDuration: `${duration}ms`,
      '--confetti-drift': `${drift}px`,
      '--confetti-spin': `${spin}deg`,
    },
  };
});
const title = computed(() => {
  const f = fight.value;
  if (!f) return '';
  if (f.mode === 'duel') return 'Duel';
  if (f.mode === 'bot') return 'Bot duel';
  if (f.mode === 'party') return `BOSS PARTY · Floor ${f.floor}`;
  return isBossFloor(f.floor) ? `BOSS · Floor ${f.floor}` : `Floor ${f.floor}`;
});
// Подпись над полоской: в башне имя героя, в дуэли ник зрителя (героя видно на арене); уровень и ★ у соперника только в дуэли
const heroLabel = computed(() => {
  const f = fight.value;
  if (!f) return '';
  return `${formatHeroNameWithAscension(f.hero.name, f.heroAscension)} · lvl ${f.level}`;
});
const helperLabel = computed(() => {
  const h = fight.value?.helper;
  if (!h) return '';
  return `${formatHeroNameWithAscension(h.name, h.ascension)} · lvl ${h.level}`;
});
const enemyLabel = computed(() => {
  const f = fight.value;
  if (!f) return '';
  return f.enemy.level ? `${formatHeroNameWithAscension(f.enemy.name, f.enemy.ascension)} · lvl ${f.enemy.level}` : f.enemy.name;
});

const ensureScene = async (): Promise<TowerScene | null> => {
  if (scene) return scene;
  const el = host.value;
  if (!el) return null;
  const { createTowerGame } = await import('~/phaser/createTowerGame');
  if (disposed) return null;
  const created = await createTowerGame(el, overlayScale.value);
  game = created.game;
  scene = created.scene;
  return scene;
};

watch(
  fight,
  async (current) => {
    if (!current) {
      visible.value = false;
      return;
    }
    heroHp.value = current.hero.maxHp;
    helperHp.value = current.helper?.maxHp ?? 0;
    enemyHp.value = current.enemy.maxHp;
    result.value = null;
    visible.value = true;
    const arena = await ensureScene();
    if (!arena || disposed || tower.current?.id !== current.id) return;
    await arena.play(current, {
      onTurn: (turn) => {
        heroHp.value = turn.heroHp;
        if (turn.helperHp !== undefined) helperHp.value = turn.helperHp;
        enemyHp.value = turn.enemyHp;
      },
      onResult: (won) => {
        result.value = won ? (current.firstConquer ? 'conquer' : 'win') : 'lose';
      },
      onEnd: () => {
        if (tower.current?.id === current.id) tower.finish();
      },
    });
  },
  { immediate: true, flush: 'post' },
);

onMounted(() => {
  tower.setMounted(true);
});

onBeforeUnmount(() => {
  disposed = true;
  tower.setMounted(false);
  game?.destroy(true);
  game = null;
  scene = null;
});
</script>

<template>
  <Transition name="arena-fade">
    <div
      v-if="showConquerConfetti"
      class="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      <span
        v-for="piece in CONFETTI_PIECES"
        :key="piece.id"
        class="conquer-confetti absolute -top-6 rounded-[2px] shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
        :style="piece.style"
      />
    </div>
  </Transition>

  <Transition name="arena-fade">
    <GlassFrame
      v-show="visible"
      corners
      surface="strong"
      class="pointer-events-none absolute right-3 bottom-64 overflow-hidden rounded-2xl"
      :style="{ width: ARENA_WIDTH + 'px' }"
    >
      <div
        class="flex items-center justify-between gap-3 border-b px-4 py-2.5"
        style="border-color: var(--glass-divider)"
      >
        <div class="text-base font-bold tracking-wide text-glass-brass-text uppercase">{{ title }}</div>
        <div class="truncate text-base font-semibold text-zinc-300/90">{{ fight?.displayName }}</div>
      </div>

      <!-- Полоски HP вынесены в отдельную строку выше канваса, чтобы никогда не накладываться на героев и цифры урона -->
      <div class="flex items-start justify-between gap-3 px-4 pt-2.5 pb-1">
        <div class="flex flex-col gap-1.5">
          <TowerHpBar
            :value="heroHp"
            :max="fight?.hero.maxHp ?? 1"
            :name="heroLabel"
            align="left"
          />
          <TowerHpBar
            v-if="fight?.helper"
            :value="helperHp"
            :max="fight.helper.maxHp"
            :name="helperLabel"
            align="left"
            class="opacity-95"
          />
        </div>
        <TowerHpBar
          :value="enemyHp"
          :max="fight?.enemy.maxHp ?? 1"
          :name="enemyLabel"
          align="right"
        />
      </div>

      <div
        class="relative"
        :style="{ height: ARENA_HEIGHT + 'px' }"
      >
        <div
          ref="host"
          class="phaser-host absolute inset-0"
        />

        <Transition name="arena-fade">
          <div
            v-if="result"
            class="absolute inset-x-0 top-1/3 flex justify-center"
          >
            <div
              class="rounded-xl border-2 px-6 py-1.5 text-2xl font-extrabold tracking-wider uppercase shadow-[0_8px_20px_rgba(0,0,0,0.5)]"
              :class="
                result === 'conquer'
                  ? 'border-amber-300/80 bg-amber-950/92 text-amber-200'
                  : result === 'win'
                    ? 'border-teal-300/70 bg-teal-950/92 text-teal-200'
                    : 'border-rose-400/70 bg-rose-950/92 text-rose-200'
              "
            >
              {{ result === 'conquer' ? '👑 Tower Conqueror' : result === 'win' ? 'Victory' : 'Defeat' }}
            </div>
          </div>
        </Transition>
      </div>

      <div
        v-if="fight && (!fight.mode || fight.mode === 'party')"
        class="border-t px-4 py-1.5"
        style="border-color: var(--glass-divider)"
      >
        <TowerBonusChip :id="fight.bonus" />
      </div>

      <div
        v-if="fight?.queued.length"
        class="truncate border-t px-4 py-1.5 text-[13px] font-medium text-zinc-400"
        style="border-color: var(--glass-divider)"
      >
        Up next: {{ fight.queued.join(', ') }}
      </div>
    </GlassFrame>
  </Transition>
</template>

<style scoped>
.phaser-host :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}
.arena-fade-enter-active,
.arena-fade-leave-active {
  transition: opacity 300ms;
}
.arena-fade-enter-from,
.arena-fade-leave-to {
  opacity: 0;
}

@keyframes conquer-fall {
  0% {
    transform: translate3d(0, -24px, 0) rotate(0deg);
    opacity: 0;
  }
  8% {
    opacity: 1;
  }
  85% {
    opacity: 1;
  }
  100% {
    transform: translate3d(var(--confetti-drift, 40px), 1120px, 0) rotate(var(--confetti-spin, 540deg));
    opacity: 0;
  }
}

.conquer-confetti {
  animation-name: conquer-fall;
  animation-timing-function: cubic-bezier(0.2, 0.6, 0.35, 1);
  animation-fill-mode: both;
}
</style>
