<script setup lang="ts">
import type Phaser from 'phaser';
import type { RaidBossScene } from '~/phaser/RaidBossScene';
import { RAID_ARENA_HEIGHT, RAID_ARENA_WIDTH } from '~/phaser/RaidBossScene';
import type { RaidBossHitsPayload } from '#shared/events';
import {
  getRaidBossModifier,
  isSmallSquadCount,
  RAID_BOSS_CONFIG,
  RAID_BOSS_SMALL_SQUAD_BUFF,
  raidBossPhase,
} from '#shared/raidBoss';
import { calcTankRaidAura } from '#shared/passives';
import {
  BOSS_CALLS,
  BOSS_LOST,
  BOSS_PHASE,
  BOSS_START,
  BOSS_WON,
  HERO_CRIES,
  HERO_FIRST_CRIES,
  createDeck,
} from '#shared/raidBossPhrases';

// Рейд-босс по центру сцены. Бой считает бот и присылает его по ходу; здесь он только проигрывается:
// герои встают в ряд, бьют сами, над боссом летят числа, полоса падает, в конце сундук.
// Phaser грузится динамически: он трогает window и canvas, и на сервере его импорт упал бы.
const store = useRaidBossStore();
const overlayScale = useOverlayScale();
const host = ref<HTMLElement | null>(null);
let game: Phaser.Game | null = null;
let scenePromise: Promise<RaidBossScene | null> | null = null;
let disposed = false;

watch(overlayScale, (value) => {
  void scenePromise?.then((scene) => scene?.setRenderScale(value));
});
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
      kind === 'raid' && by ? `Raid from ${by}` : kind === 'points' && by ? `Summoned by ${by}` : 'A boss approaches';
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
const timerLabel = computed(() => (store.phase === 'joining' ? 'Fight in' : 'Time left'));
// Зоны тревоги: за 20 секунд до конца боя «поторопитесь» (янтарь), за 10 - красная (тряска, виньетка). В окне
// вступления красным становятся последние 5 секунд: пора писать !boss
const zone = computed<'calm' | 'warn' | 'hot'>(() => {
  if (store.phase === 'joining') return joinLeft.value <= 5 ? 'hot' : 'calm';
  if (store.phase !== 'fighting') return 'calm';
  return fightLeft.value <= 10 ? 'hot' : fightLeft.value <= 20 ? 'warn' : 'calm';
});
const RING_RADIUS = 52;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
// Доля оставшегося времени для кольца: убывает плавно, а не по секундам
const timerPct = computed(() => {
  if (store.phase === 'joining') return joinPct.value / 100;
  const left = store.fightMs - (now.value - store.fightStartedAt);
  return store.fightMs > 0 ? Math.max(0, Math.min(1, left / store.fightMs)) : 0;
});
const ringColor = computed(() =>
  zone.value === 'hot' ? 'var(--sticker-rose)' : zone.value === 'warn' ? '#e6b450' : 'var(--sticker-mint)',
);
// Последние три секунды боя: огромная цифра по центру арены
const finalCount = computed(() => (store.phase === 'fighting' && fightLeft.value >= 1 && fightLeft.value <= 3 ? fightLeft.value : null));
const crowdCount = computed(() => Math.max(0, store.count - RAID_BOSS_CONFIG.SHOWN_HEROES));

// Активные баффы боя: ручной модификатор (если не обычный) и авто-бафф малого отряда (2–3 бойца)
const activeBuffs = computed<{ id: string; label: string; detail: string; tone: 'brass' | 'mint' }[]>(() => {
  const list: { id: string; label: string; detail: string; tone: 'brass' | 'mint' }[] = [];
  if (store.modifier !== 'none') {
    const mod = getRaidBossModifier(store.modifier);
    list.push({
      id: mod.id,
      label: mod.title.en,
      detail: mod.shortEffect.en,
      tone: 'brass',
    });
  }
  const hasSmallSquad = store.phase === 'joining' ? isSmallSquadCount(store.count) : store.smallSquad;
  if (hasSmallSquad) {
    list.push({
      id: RAID_BOSS_SMALL_SQUAD_BUFF.id,
      label: RAID_BOSS_SMALL_SQUAD_BUFF.title.en,
      detail: RAID_BOSS_SMALL_SQUAD_BUFF.shortEffect.en,
      tone: 'mint',
    });
  }
  const aura = store.phase === 'joining' ? calcTankRaidAura(store.fighters) : store.tankAura;
  if (aura > 0) {
    const pct = Math.round(aura * 1000) / 10;
    list.push({
      id: 'tank-aura',
      label: 'Tank Aura',
      detail: `+${Number.isInteger(pct) ? pct : pct.toFixed(1)}% DMG`,
      tone: 'mint',
    });
  }
  return list;
});

const ensureScene = (): Promise<RaidBossScene | null> => {
  const el = host.value;
  if (!el || disposed) return Promise.resolve(null);
  scenePromise ??= (async () => {
    try {
      const { createRaidBossGame } = await import('~/phaser/createRaidBossGame');
      if (disposed) return null;
      const created = await createRaidBossGame(el, overlayScale.value);
      game = created.game;
      return created.scene;
    } catch (error) {
      scenePromise = null;
      console.error('[raid-boss] failed to create arena scene:', error);
      return null;
    }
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

const PHASE_TEXT = ['', 'Boss enraged!', 'Final push!'] as const;

// Реплики (shared/raidBossPhrases.ts): колоды без повторов, живут, пока открыта страница, поэтому
// следующий босс и следующие герои говорят уже другое
const nextCall = createDeck(BOSS_CALLS);
const nextStart = createDeck(BOSS_START);
const nextPhaseSay = [createDeck(BOSS_PHASE[0]), createDeck(BOSS_PHASE[1])] as const;
const nextWon = createDeck(BOSS_WON);
const nextLost = createDeck(BOSS_LOST);
const nextCry = createDeck(HERO_CRIES);
const nextFirstCry = createDeck(HERO_FIRST_CRIES);

const bossSays = ref<string | null>(null);
const sayBoss = (text: string, ms = 4000) => {
  if (!text) return;
  bossSays.value = text;
  later(ms, () => {
    if (bossSays.value === text) bossSays.value = null;
  });
};

// Удары секунды расставляются по своим моментам, полоса падает вместе с ними и сверяется с ботом в конце
const playHits = (batch: RaidBossHitsPayload) => {
  let phase = raidBossPhase(hp.value, store.maxHp);
  const apply = (damage: number) => {
    hp.value = Math.max(0, hp.value - damage);
    const next = raidBossPhase(hp.value, store.maxHp);
    if (next > phase && hp.value > 0) {
      phase = next;
      showBanner(PHASE_TEXT[next]);
      sayBoss(nextPhaseSay[next - 1]?.() ?? '', 3000);
      void ensureScene().then((arena) => arena?.setPhase(next));
    }
  };
  for (const hit of batch.hits) {
    later(hit.at, () => {
      dealt.value = { ...dealt.value, [hit.userId]: (dealt.value[hit.userId] ?? 0) + hit.damage };
      void ensureScene().then((arena) => arena?.hit(hit.userId, hit.damage, hit.crit, hit.proc));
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
      void ensureScene().then(async (arena) => {
        if (!arena) return;
        await arena.addHero(fighter.userId, fighter.heroId, fighter.displayName);
        const first = store.fighters[0]?.userId === fighter.userId;
        arena.say(fighter.userId, first ? nextFirstCry() : nextCry());
      });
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
    bossSays.value = null;
    const restorePhase = store.phase;
    const restoreHp = store.syncedBossHp;
    const restoreMaxHp = store.maxHp;
    const restoreFighters = store.fighters.slice(0, RAID_BOSS_CONFIG.SHOWN_HEROES);
    const restoreJoinStartedAt = store.joinStartedAt;
    const restoreBoss = store.boss;
    hp.value = restorePhase === 'fighting' ? (restoreHp ?? restoreMaxHp) : 0;
    dealt.value = {};
    if (id === undefined || !restoreBoss) {
      const arena = await scenePromise;
      if (arena && !disposed && store.boss?.id === undefined) arena.clear();
      return;
    }
    const arena = await ensureScene();
    if (!arena || disposed || store.boss?.id !== id) return;
    arena.clear();
    await arena.showBoss(restoreBoss.boss.id);
    if (disposed || store.boss?.id !== id) return;
    if (restorePhase === 'fighting') {
      hp.value = restoreHp ?? restoreMaxHp;
      arena.setPhase(raidBossPhase(hp.value, restoreMaxHp));
    }
    // Восстанавливаем героев, если оверлей открыли или перезагрузили посреди вступления или боя
    for (const fighter of restoreFighters) {
      await arena.addHero(fighter.userId, fighter.heroId, fighter.displayName);
    }
    // Реплики босса в окне вступления: первая сразу после выхода, дальше каждые ~6 с, перед боем «начнём»
    if (restorePhase === 'joining') {
      const joinMs = restoreBoss.joinMs;
      const spent = Date.now() - restoreJoinStartedAt;
      for (let at = 1500; at < joinMs - 6000; at += 6000) later(Math.max(0, at - spent), () => sayBoss(nextCall(), 4500));
      later(Math.max(0, joinMs - 4000 - spent), () => sayBoss(nextStart(), 3500));
    }
  },
  { flush: 'post', immediate: true },
);

watch(
  () => store.phase,
  (phase) => {
    if (phase === 'fighting') hp.value = store.syncedBossHp ?? store.maxHp;
  },
);

watch(
  () => store.result,
  (result) => {
    if (!result) return;
    clearTimers();
    if (result.outcome !== 'cancelled') sayBoss(result.outcome === 'won' ? nextWon() : nextLost(), 5000);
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
    <GlassFrame
      v-show="visible"
      corners
      surface="strong"
      class="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 overflow-hidden rounded-2xl"
      :style="{ width: RAID_ARENA_WIDTH + 'px' }"
    >
      <div
        class="flex items-center justify-between gap-3 border-b px-5 py-2.5"
        style="border-color: var(--glass-divider)"
      >
        <div class="flex min-w-0 items-center gap-2 text-base font-bold tracking-[0.06em] text-rose-200 uppercase">
          <IconFoxMark aria-hidden="true" class="size-4 shrink-0 text-rose-300/80" />
          <span class="truncate">Boss · {{ bossName }}</span>
        </div>
        <div class="shrink-0 truncate text-base font-semibold text-zinc-300/90">{{ source }}</div>
      </div>

      <div
        v-if="store.phase === 'joining' || store.maxHp > 0"
        class="border-b px-4 py-2.5"
        style="border-color: var(--glass-divider)"
      >
        <div
          v-if="store.phase === 'joining'"
          class="flex flex-col gap-y-1.5"
        >
          <div class="flex items-center justify-between text-lg font-bold text-white">
            <span class="text-2xl" :class="zone === 'hot' ? 'prompt-hurry' : ''">Type <span class="fox-mono rounded-md border border-amber-200/35 bg-amber-200/14 px-2.5 py-0.5 text-glass-brass-text">!boss</span> to join the fight</span>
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
          class="phaser-host absolute inset-0"
        />
        <!-- Таймер по центру: кольцо убывает, цифры тикают; зоны тревоги за 20 и 10 секунд до конца -->
        <div
          v-if="store.phase === 'joining' || store.phase === 'fighting'"
          class="absolute inset-x-0 top-2 flex items-start justify-center gap-3"
        >
          <div aria-hidden="true" class="invisible w-16" />
          <div
            class="timer-orb relative flex size-[124px] items-center justify-center rounded-full border-2 border-amber-200/45 bg-glass-obsidian/92 shadow-[0_8px_22px_rgba(0,0,0,0.58)]"
            :class="[`zone-${zone}`]"
          >
            <svg
              class="absolute inset-0 -rotate-90"
              viewBox="0 0 124 124"
            >
              <circle cx="62" cy="62" :r="RING_RADIUS" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="8" />
              <circle
                cx="62"
                cy="62"
                :r="RING_RADIUS"
                fill="none"
                :stroke="ringColor"
                stroke-width="8"
                stroke-linecap="round"
                :stroke-dasharray="RING_LENGTH"
                :stroke-dashoffset="RING_LENGTH * (1 - timerPct)"
              />
            </svg>
            <div class="relative flex flex-col items-center">
              <span class="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">{{ timerLabel }}</span>
              <span
                :key="timerText"
                class="timer-digits fox-mono text-4xl leading-none font-bold text-white"
                :class="zone === 'hot' ? 'text-sticker-rose' : zone === 'warn' ? 'text-[#e6b450]' : ''"
              >{{ timerText }}</span>
            </div>
          </div>
          <div class="fox-mono w-16 rounded-xl border-2 border-amber-200/30 bg-glass-obsidian/90 px-2.5 py-1.5 text-center text-lg font-bold text-glass-brass-text shadow-[0_6px_14px_rgba(0,0,0,0.45)]">
            ⚔ {{ store.count }}
          </div>
        </div>

        <!-- Облачко босса: в едином тёмном стиле Fox Glass -->
        <Transition name="arena-fade">
          <div
            v-if="bossSays"
            :key="bossSays"
            class="fox-glass-pill absolute top-3 right-5 max-w-[260px] rounded-2xl px-4 py-2 text-base font-semibold text-zinc-100"
          >
            {{ bossSays }}
            <span class="absolute right-12 -bottom-1.5 size-3 rotate-45 border-r border-b border-amber-200/30 bg-[#0d0f16]" />
          </div>
        </Transition>

        <!-- Красная виньетка по краям арены, пока зона «горит» -->
        <div
          v-if="zone === 'hot'"
          class="vignette pointer-events-none absolute inset-0"
        />

        <!-- Последние три секунды: огромные 3, 2, 1 -->
        <div
          v-if="finalCount !== null"
          class="pointer-events-none absolute inset-x-0 bottom-2 flex items-end justify-center"
        >
          <span
            :key="finalCount"
            class="final-count fox-mono text-[150px] leading-none font-black text-sticker-rose"
          >{{ finalCount }}</span>
        </div>

        <!-- Слева сверху: живой топ по урону и правее от него компактная плашка активных баффов арены -->
        <div class="absolute top-2 left-3 flex items-start gap-2">
          <div class="flex flex-col items-start gap-1.5">
            <ol
              v-if="store.phase === 'fighting' && liveTop.length > 0"
              class="fox-glass-pill min-w-44 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-zinc-100"
            >
              <li
                v-for="(entry, index) in liveTop"
                :key="entry.userId"
                class="flex items-center justify-between gap-3"
              >
                <span class="truncate">{{ index + 1 }}. {{ entry.name }}</span>
                <span class="fox-mono text-glass-brass-soft">{{ entry.damage }}</span>
              </li>
            </ol>
            <div
              v-if="crowdCount > 0"
              class="fox-glass-pill rounded-lg px-2 py-1 text-sm font-semibold text-zinc-200"
            >
              +{{ crowdCount }} fighters
            </div>
          </div>

          <ul
            v-if="activeBuffs.length > 0"
            class="fox-glass-pill flex max-w-[214px] flex-col gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <li
              v-for="buff in activeBuffs"
              :key="buff.id"
              class="flex items-baseline justify-between gap-2.5 leading-snug"
            >
              <span
                class="truncate"
                :class="buff.tone === 'mint' ? 'text-emerald-200' : 'text-glass-brass-text'"
              >{{ buff.label }}</span>
              <span class="fox-mono shrink-0 text-[11px] text-zinc-300/90">{{ buff.detail }}</span>
            </li>
          </ul>
        </div>

        <Transition name="arena-fade">
          <div
            v-if="banner"
            class="absolute inset-x-0 top-24 flex justify-center"
          >
            <div class="rounded-xl border-2 border-rose-400/75 bg-rose-950/92 px-6 py-1.5 text-2xl font-extrabold tracking-wider text-rose-100 uppercase shadow-[0_8px_20px_rgba(0,0,0,0.55)]">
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
    </GlassFrame>
  </Transition>
</template>

<style scoped>
.timer-digits {
  display: inline-block;
  animation: digit-tick 0.45s ease-out;
}
.zone-warn .timer-digits {
  animation-name: digit-tick-warn;
}
.zone-hot .timer-digits {
  animation-name: digit-tick-hot;
}
.zone-warn {
  box-shadow:
    0 0 18px 2px rgba(230, 180, 80, 0.55),
    0 8px 18px rgba(0, 0, 0, 0.5);
}
.zone-hot {
  animation: orb-shake 0.35s linear infinite;
  box-shadow:
    0 0 26px 6px rgba(224, 138, 164, 0.75),
    0 8px 18px rgba(0, 0, 0, 0.5);
}
.vignette {
  box-shadow:
    inset 0 0 70px 14px rgba(224, 70, 100, 0.55),
    inset 0 0 160px 40px rgba(224, 70, 100, 0.25);
  animation: vignette-beat 1s ease-in-out infinite;
}
.final-count {
  -webkit-text-stroke: 8px #1b1620;
  paint-order: stroke fill;
  animation: final-pop 1s ease-out forwards;
}
.prompt-hurry {
  animation: hurry-blink 0.5s ease-in-out infinite;
}
@keyframes digit-tick {
  from {
    transform: scale(1.25);
  }
  to {
    transform: scale(1);
  }
}
@keyframes digit-tick-warn {
  from {
    transform: scale(1.4);
  }
  to {
    transform: scale(1);
  }
}
@keyframes digit-tick-hot {
  from {
    transform: scale(1.7);
  }
  to {
    transform: scale(1);
  }
}
@keyframes orb-shake {
  0%,
  100% {
    transform: translate(0, 0);
  }
  25% {
    transform: translate(-2px, 1px);
  }
  50% {
    transform: translate(2px, -1px);
  }
  75% {
    transform: translate(-1px, -2px);
  }
}
@keyframes vignette-beat {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}
@keyframes final-pop {
  0% {
    transform: scale(2);
    opacity: 0;
  }
  25% {
    transform: scale(1);
    opacity: 0.95;
  }
  100% {
    transform: scale(0.8);
    opacity: 0;
  }
}
@keyframes hurry-blink {
  50% {
    opacity: 0.45;
  }
}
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
