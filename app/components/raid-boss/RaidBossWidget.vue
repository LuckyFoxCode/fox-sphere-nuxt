<script setup lang="ts">
import type Phaser from 'phaser';
import type { RaidBossScene } from '~/phaser/RaidBossScene';
import { RAID_ARENA_HEIGHT, RAID_ARENA_WIDTH } from '~/phaser/RaidBossScene';
import type { RaidBossHitsPayload } from '#shared/events';
import { RAID_BOSS_CONFIG, raidBossPhase } from '#shared/raidBoss';

// Рейд-босс по центру сцены. Бой считает бот и присылает его по ходу; здесь он только проигрывается:
// герои встают в ряд, бьют сами, над боссом летят числа, полоса падает, в конце сундук.
// Phaser грузится динамически: он трогает window и canvas, и на сервере его импорт упал бы.
const store = useRaidBossStore();
const host = ref<HTMLElement | null>(null);
let game: Phaser.Game | null = null;
let scenePromise: Promise<RaidBossScene | null> | null = null;
let disposed = false;
let timers: ReturnType<typeof setTimeout>[] = [];

const hp = ref(0);
const banner = ref<string | null>(null);
const now = ref(Date.now());
let ticker: ReturnType<typeof setInterval> | undefined;

const visible = computed(() => store.phase !== 'idle');
// Подписи помнятся: пока виджет гаснет, состояние уже сброшено, и пустая шапка мелькала бы на выходе
const bossName = ref('');
const source = ref('');
watch(
  () => store.boss,
  (current) => {
    if (!current) return;
    bossName.value = current.boss.name;
    const { kind, by } = current.source;
    source.value =
      kind === 'raid' && by ? `Рейд от ${by}` : kind === 'points' && by ? `Призвал ${by}` : 'Босс пришёл на стрим';
  },
  { immediate: true },
);
const seconds = (ms: number) => Math.max(0, Math.ceil(ms / 1000));
const joinLeft = computed(() => seconds((store.boss?.joinMs ?? 0) - (now.value - store.joinStartedAt)));
const joinPct = computed(() => {
  const total = store.boss?.joinMs ?? 0;
  return total > 0 ? Math.max(0, Math.min(100, ((total - (now.value - store.joinStartedAt)) / total) * 100)) : 0;
});
const fightLeft = computed(() => seconds(store.fightMs - (now.value - store.fightStartedAt)));
// Рисуем только первых SHOWN_HEROES, остальные одним счётчиком
// Живой топ по урону: считается по ударам, что приходят по одному, то есть только у героев, нарисованных
// по отдельности. Итоговый топ-3 в конце боя берётся у бота и учитывает всех
const dealt = ref<Record<string, number>>({});
const liveTop = computed(() =>
  Object.entries(dealt.value)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([userId, damage]) => ({
      userId,
      damage,
      name: store.fighters.find((fighter) => fighter.userId === userId)?.displayName ?? '',
    })),
);
const clock = (total: number) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
const timerText = computed(() => (store.phase === 'joining' ? String(joinLeft.value) : clock(fightLeft.value)));
const timerLabel = computed(() => (store.phase === 'joining' ? 'Бой через' : 'До конца боя'));
const timerHot = computed(() => store.phase === 'fighting' && fightLeft.value <= 10);
const crowdCount = computed(() => Math.max(0, store.count - RAID_BOSS_CONFIG.SHOWN_HEROES));

const ensureScene = (): Promise<RaidBossScene | null> => {
  scenePromise ??= (async () => {
    const el = host.value;
    if (!el) return null;
    const { createRaidBossGame } = await import('~/phaser/createRaidBossGame');
    if (disposed) return null;
    const created = await createRaidBossGame(el);
    game = created.game;
    return created.scene;
  })();
  return scenePromise;
};

const later = (ms: number, fn: () => void) => {
  timers.push(setTimeout(fn, ms));
};
const clearTimers = () => {
  for (const timer of timers) clearTimeout(timer);
  timers = [];
};

const showBanner = (text: string) => {
  banner.value = text;
  later(2200, () => {
    if (banner.value === text) banner.value = null;
  });
};

const PHASE_TEXT = ['', 'Босс в ярости!', 'Последний рывок!'] as const;

// Удары секунды расставляются по своим моментам, полоса падает вместе с ними и сверяется с ботом в конце
const playHits = (batch: RaidBossHitsPayload) => {
  let phase = raidBossPhase(hp.value, store.maxHp);
  const apply = (damage: number) => {
    hp.value = Math.max(0, hp.value - damage);
    const next = raidBossPhase(hp.value, store.maxHp);
    if (next > phase && hp.value > 0) {
      phase = next;
      showBanner(PHASE_TEXT[next]);
      void ensureScene().then((arena) => arena?.setPhase(next));
    }
  };
  for (const hit of batch.hits) {
    later(hit.at, () => {
      dealt.value = { ...dealt.value, [hit.userId]: (dealt.value[hit.userId] ?? 0) + hit.damage };
      void ensureScene().then((arena) => arena?.hit(hit.userId, hit.damage, hit.crit));
      apply(hit.damage);
    });
  }
  if (batch.crowd) {
    // Толпу раскладываем на четыре числа по секунде: одно большое выглядело бы залпом
    const part = Math.max(1, Math.round(batch.crowd.damage / 4));
    for (let tick = 0; tick < 4; tick += 1) {
      later(tick * 250, () => {
        void ensureScene().then((arena) => arena?.crowd(part));
        apply(part);
      });
    }
  }
  later(RAID_BOSS_CONFIG.BATCH_MS + 50, () => {
    hp.value = batch.bossHp;
  });
};

const unsubscribe: (() => void)[] = [];

onMounted(() => {
  ticker = setInterval(() => (now.value = Date.now()), 200);
  unsubscribe.push(
    store.subscribeJoins((fighter) => {
      void ensureScene().then((arena) => arena?.addHero(fighter.userId, fighter.heroId, fighter.displayName));
    }),
    store.subscribeHits(playHits),
  );
});

// Новый босс: чистая арена и сам босс; чужие таймеры прошлого боя больше не нужны
watch(
  () => store.boss?.id,
  async (id) => {
    clearTimers();
    banner.value = null;
    hp.value = 0;
    dealt.value = {};
    const arena = await ensureScene();
    if (!arena || disposed) return;
    arena.clear();
    if (id !== undefined && store.boss) await arena.showBoss(store.boss.boss.id);
  },
  { flush: 'post' },
);

watch(
  () => store.phase,
  (phase) => {
    if (phase === 'fighting') hp.value = store.maxHp;
  },
);

watch(
  () => store.result,
  (result) => {
    if (!result) return;
    clearTimers();
    void ensureScene().then((arena) => {
      if (result.outcome === 'won') arena?.win();
      else arena?.lose();
    });
    hp.value = result.outcome === 'won' ? 0 : result.bossHp;
  },
);

onBeforeUnmount(() => {
  disposed = true;
  clearInterval(ticker);
  clearTimers();
  for (const off of unsubscribe) off();
  game?.destroy(true);
  game = null;
});
</script>

<template>
  <Transition name="arena-fade">
    <div
      v-show="visible"
      class="font-quicksand pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 rounded-2xl border-2 border-sticker-edge bg-sticker-body/95 text-sticker-ink shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
      :style="{ width: RAID_ARENA_WIDTH + 'px' }"
    >
      <div class="flex items-center justify-between gap-3 border-b-2 border-sticker-edge/60 px-4 py-2.5">
        <div class="text-base font-extrabold tracking-wide uppercase">Босс · {{ bossName }}</div>
        <div class="truncate text-base font-bold text-sticker-ink/85">{{ source }}</div>
      </div>

      <div
        v-if="store.phase === 'joining' || store.maxHp > 0"
        class="border-b-2 border-sticker-edge/60 px-4 py-2.5"
      >
        <div
          v-if="store.phase === 'joining'"
          class="flex flex-col gap-y-1.5"
        >
          <div class="flex items-center justify-between text-lg font-extrabold">
            <span class="text-2xl">Пиши <span class="rounded-md bg-sticker-track px-2.5 py-0.5 text-sticker-mint">!boss</span> и вступай в бой</span>
          </div>
          <div class="h-2.5 w-full overflow-hidden rounded-full border-2 border-sticker-edge bg-sticker-well">
            <div
              class="h-full bg-sticker-mint"
              :style="{ width: joinPct + '%' }"
            />
          </div>
        </div>
        <div
          v-else
          class="flex items-center gap-x-4"
        >
          <div class="min-w-0 flex-1">
            <RaidBossHpBar
              :value="hp"
              :max="store.maxHp"
            />
          </div>
        </div>
      </div>

      <div
        class="relative"
        :style="{ height: RAID_ARENA_HEIGHT + 'px' }"
      >
        <div
          ref="host"
          class="absolute inset-0"
        />
        <!-- Таймер по центру: в окне вступления отсчёт до боя, в бою до конца; последние 10 секунд красные -->
        <div
          v-if="store.phase === 'joining' || store.phase === 'fighting'"
          class="absolute inset-x-0 top-2 flex items-start justify-center gap-3"
        >
          <div class="flex flex-col items-center rounded-xl border-2 border-sticker-edge bg-sticker-body/90 px-5 py-1 shadow-[0_6px_14px_rgba(0,0,0,0.4)]">
            <span class="text-xs font-bold tracking-wider uppercase text-sticker-ink/70">{{ timerLabel }}</span>
            <span
              class="text-5xl leading-none font-extrabold tabular-nums"
              :class="timerHot ? 'timer-hot text-sticker-rose' : ''"
            >{{ timerText }}</span>
          </div>
          <!-- Невидимая копия слева держит таймер ровно по центру арены -->
          <div aria-hidden="true" class="invisible rounded-xl border-2 px-3 py-1.5 text-xl font-extrabold tabular-nums">⚔ {{ store.count }}</div>
          <div class="rounded-xl border-2 border-sticker-edge bg-sticker-track px-3 py-1.5 text-xl font-extrabold tabular-nums shadow-[0_6px_14px_rgba(0,0,0,0.4)]">
            ⚔ {{ store.count }}
          </div>
        </div>

        <!-- Слева сверху: живой топ по урону и счётчик остальных бойцов; герои и босс стоят ниже -->
        <div class="absolute top-2 left-3 flex flex-col items-start gap-1.5">
          <ol
            v-if="store.phase === 'fighting' && liveTop.length > 0"
            class="min-w-44 rounded-lg border-2 border-sticker-edge bg-sticker-body/80 px-2.5 py-1.5 text-sm font-bold"
          >
            <li
              v-for="(entry, index) in liveTop"
              :key="entry.userId"
              class="flex items-center justify-between gap-3"
            >
              <span class="truncate">{{ index + 1 }}. {{ entry.name }}</span>
              <span class="tabular-nums text-sticker-mint">{{ entry.damage }}</span>
            </li>
          </ol>
          <div
            v-if="crowdCount > 0"
            class="rounded-md bg-sticker-track px-2 py-1 text-sm font-bold"
          >
            +{{ crowdCount }} бойцов
          </div>
        </div>

        <Transition name="arena-fade">
          <div
            v-if="banner"
            class="absolute inset-x-0 top-24 flex justify-center"
          >
            <div class="rounded-xl border-2 border-sticker-edge bg-sticker-rose px-6 py-1.5 text-2xl font-extrabold tracking-wider text-[#2e1620] uppercase shadow-[0_6px_14px_rgba(0,0,0,0.45)]">
              {{ banner }}
            </div>
          </div>
        </Transition>

        <RaidBossResult
          v-if="store.phase === 'ended' && store.result"
          :result="store.result"
          :boss-name="bossName"
        />
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.timer-hot {
  animation: timer-pulse 1s ease-in-out infinite;
}
@keyframes timer-pulse {
  50% {
    transform: scale(1.12);
  }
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
