<script setup lang="ts">
import type Phaser from 'phaser';
import type { TowerScene } from '~/phaser/TowerScene';
import { ARENA_HEIGHT, ARENA_WIDTH } from '~/phaser/TowerScene';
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
const enemyHp = ref(0);
const result = ref<'win' | 'lose' | null>(null);
// Пока листы грузятся в первый раз, карточка уже на экране, и этот флаг не даёт показать пустую арену
const visible = ref(false);

const fight = computed(() => tower.current);
const title = computed(() => {
  const f = fight.value;
  if (!f) return '';
  if (f.mode === 'duel') return 'Duel';
  if (f.mode === 'bot') return 'Bot duel';
  return isBossFloor(f.floor) ? `BOSS · Floor ${f.floor}` : `Floor ${f.floor}`;
});
// Подпись над полоской: в башне имя героя, в дуэли ник зрителя (героя видно на арене); уровень у соперника только в дуэли
const heroLabel = computed(() => {
  const f = fight.value;
  if (!f) return '';
  return `${f.hero.name} · lvl ${f.level}`;
});
const enemyLabel = computed(() => {
  const f = fight.value;
  if (!f) return '';
  return f.enemy.level ? `${f.enemy.name} · lvl ${f.enemy.level}` : f.enemy.name;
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
    enemyHp.value = current.enemy.maxHp;
    result.value = null;
    visible.value = true;
    const arena = await ensureScene();
    if (!arena || disposed || tower.current?.id !== current.id) return;
    await arena.play(current, {
      onTurn: (turn) => {
        heroHp.value = turn.heroHp;
        enemyHp.value = turn.enemyHp;
      },
      onResult: (won) => (result.value = won ? 'win' : 'lose'),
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

      <div
        class="relative"
        :style="{ height: ARENA_HEIGHT + 'px' }"
      >
        <div
          ref="host"
          class="phaser-host absolute inset-0"
        />
        <div class="absolute top-2 left-4">
          <TowerHpBar
            :value="heroHp"
            :max="fight?.hero.maxHp ?? 1"
            :name="heroLabel"
            align="left"
          />
        </div>
        <div class="absolute top-2 right-4">
          <TowerHpBar
            :value="enemyHp"
            :max="fight?.enemy.maxHp ?? 1"
            :name="enemyLabel"
            align="right"
          />
        </div>

        <Transition name="arena-fade">
          <div
            v-if="result"
            class="absolute inset-x-0 top-1/3 flex justify-center"
          >
            <div
              class="rounded-xl border-2 px-6 py-1.5 text-2xl font-extrabold tracking-wider uppercase shadow-[0_8px_20px_rgba(0,0,0,0.5)]"
              :class="result === 'win' ? 'border-teal-300/70 bg-teal-950/92 text-teal-200' : 'border-rose-400/70 bg-rose-950/92 text-rose-200'"
            >
              {{ result === 'win' ? 'Victory' : 'Defeat' }}
            </div>
          </div>
        </Transition>
      </div>

      <div
        v-if="fight && !fight.mode"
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
</style>
