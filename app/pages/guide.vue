<script setup lang="ts">
// Интерактивный гид по каналу (/guide): 6 глав, стрелки, точки, свайп, ←/→ и #хэш-навигация.
import { getBossById } from '#shared/bosses';
import { COIN_EXCHANGE_PACKAGES } from '#shared/economy';
import { getShopHeroes } from '#shared/heroes';
import { BOSS_FLOORS, TOWER_CONFIG } from '#shared/tower';
import type { PublicEconomy, PublicViewers } from '#shared/viewerSite';
import { choiceProps } from '~/utils/adminUi';
import { buildPortraitStyle } from '~/utils/heroPortrait';

definePageMeta({ layout: 'site' });
const { t, fill, num } = useSiteI18n();
const copy = computed(() => t.value.guide);
useHead({ title: () => copy.value.title });

type ChapterId = 'overview' | 'heroes' | 'tower' | 'games' | 'economy' | 'community';

const CHAPTERS: readonly { id: ChapterId; icon: string }[] = [
  { id: 'overview', icon: 'i-lucide-sparkles' },
  { id: 'heroes', icon: 'i-lucide-swords' },
  { id: 'tower', icon: 'i-lucide-castle' },
  { id: 'games', icon: 'i-lucide-gamepad-2' },
  { id: 'economy', icon: 'i-lucide-coins' },
  { id: 'community', icon: 'i-lucide-users' },
];

const route = useRoute();

const indexFromHash = (hash: string): number => {
  const clean = hash.replace(/^#/, '').toLowerCase();
  const idx = CHAPTERS.findIndex((chapter) => chapter.id === clean);
  return idx >= 0 ? idx : 0;
};

// Инициализируем 0, чтобы SSR и первый клиентский рендер всегда совпадали;
// #хэш подхватываем уже в onMounted (сервер хэш не получает).
const activeIndex = ref(0);
const activeChapter = computed(() => CHAPTERS[activeIndex.value] ?? CHAPTERS[0]!);
const chapterCount = CHAPTERS.length;
const stepLabel = computed(() => `${String(activeIndex.value + 1).padStart(2, '0')} / ${String(chapterCount).padStart(2, '0')}`);

// Ленивое монтирование: главы рендерятся только после первого открытия, затем остаются в DOM (v-show),
// чтобы не грузить ~2 МБ спрайтов боссов на старте и переключаться обратно без микрозадержки.
const visited = ref<Set<ChapterId>>(new Set(['overview']));
watch(
  activeChapter,
  (chapter) => {
    if (!visited.value.has(chapter.id)) {
      const next = new Set(visited.value);
      next.add(chapter.id);
      visited.value = next;
    }
  },
  { immediate: true },
);

const goTo = (index: number, syncHash = true) => {
  const clamped = Math.max(0, Math.min(chapterCount - 1, index));
  if (clamped === activeIndex.value && !syncHash) return;
  activeIndex.value = clamped;
  const targetHash = `#${CHAPTERS[clamped]!.id}`;
  // Обновляем #хэш напрямую через history API, чтобы Vue Router scrollBehavior не ругался на отсутствие элемента с id
  if (syncHash && import.meta.client && window.location.hash !== targetHash) {
    window.history.replaceState(window.history.state, '', `${route.path}${targetHash}`);
  }
};

const prev = () => goTo(activeIndex.value - 1);
const next = () => goTo(activeIndex.value + 1);

const onHashChange = () => {
  const hash = window.location.hash;
  const idx = indexFromHash(hash);
  if (hash && idx !== activeIndex.value) activeIndex.value = idx;
};

watch(
  () => route.hash,
  (hash) => {
    const idx = indexFromHash(hash);
    if (hash && idx !== activeIndex.value) activeIndex.value = idx;
  },
);

// Клавиатура: стрелки влево/вправо, если фокус не в поле ввода
const onKeydown = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null;
  if (target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) return;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    prev();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    next();
  }
};

// Свайп на телефоне: порог 45px, игнорируем вертикальный скролл
let touchStartX = 0;
let touchStartY = 0;
const onTouchStart = (event: TouchEvent) => {
  const touch = event.touches[0];
  if (!touch) return;
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
};
const onTouchEnd = (event: TouchEvent) => {
  const touch = event.changedTouches[0];
  if (!touch) return;
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;
  if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;
  if (dx < 0) next();
  else prev();
};

// Живые цифры канала с аккуратным fallback при ошибке или пустой БД
const economy = ref<PublicEconomy | null>(null);
const viewers = ref<PublicViewers | null>(null);

const loadLiveStats = async () => {
  const [ecoResult, viewersResult] = await Promise.allSettled([
    $fetch<PublicEconomy>('/api/public/economy', { query: { period: '30' } }),
    $fetch<PublicViewers>('/api/public/viewers'),
  ]);
  if (ecoResult.status === 'fulfilled') economy.value = ecoResult.value;
  if (viewersResult.status === 'fulfilled') viewers.value = viewersResult.value;
};

onMounted(() => {
  const initialHash = window.location.hash || route.hash;
  if (initialHash) activeIndex.value = indexFromHash(initialHash);
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('hashchange', onHashChange);
  void loadLiveStats();
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  window.removeEventListener('hashchange', onHashChange);
});

const hasLiveEconomy = computed(() => Boolean(economy.value && economy.value.holders > 0));
const hasLiveViewers = computed(() => Boolean(viewers.value && viewers.value.viewers.length > 0));

const displayViewersCount = computed(() => {
  if (viewers.value && viewers.value.viewers.length > 0) {
    return viewers.value.viewers.length + viewers.value.hiddenCount;
  }
  if (economy.value && economy.value.holders > 0) return economy.value.holders;
  return 0;
});

const topViewers = computed(() =>
  [...(viewers.value?.viewers ?? [])]
    .sort((a, b) => b.coins - a.coins)
    .slice(0, 3),
);

// 9 уникальных боссов башни (этажи 5..45) — лёгкие портреты 210×180 (~31 КБ суммарно вместо 2,1 МБ листов)
const towerBosses = computed(() =>
  Object.entries(BOSS_FLOORS)
    .filter(([floor]) => Number(floor) <= TOWER_CONFIG.ACT1_FLOORS)
    .map(([floor, id]) => ({ floor: Number(floor), boss: getBossById(id) }))
    .filter((entry): entry is { floor: number; boss: NonNullable<typeof entry.boss> } => Boolean(entry.boss))
    .sort((a, b) => a.floor - b.floor),
);

const exchangeTiers = computed(() => [
  COIN_EXCHANGE_PACKAGES.pouch,
  COIN_EXCHANGE_PACKAGES.chest,
  COIN_EXCHANGE_PACKAGES.hoard,
]);

const miniGameTiles = computed(() => [
  { cmd: '!duel', label: copy.value.chapters.games.tiles.duel, icon: 'i-lucide-swords' },
  { cmd: '!spin', label: copy.value.chapters.games.tiles.spin, icon: 'i-lucide-disc-3' },
  { cmd: '!fish', label: copy.value.chapters.games.tiles.fish, icon: 'i-lucide-fish' },
  { cmd: '!pivo', label: copy.value.chapters.games.tiles.pivo, icon: 'i-lucide-beer' },
  { cmd: '!lottery', label: copy.value.chapters.games.tiles.lottery, icon: 'i-lucide-ticket' },
]);

const currentText = computed(() => {
  const id = activeChapter.value.id;
  return copy.value.chapters[id];
});

const currentActions = computed<{ label: string; to: string; icon: string; primary?: boolean }[]>(() => {
  const id = activeChapter.value.id;
  if (id === 'overview') return [{ label: copy.value.chapters.overview.links.commands, to: '/commands', icon: 'i-lucide-terminal', primary: true }];
  if (id === 'heroes') return [{ label: copy.value.chapters.heroes.links.heroes, to: '/heroes', icon: 'i-lucide-swords', primary: true }];
  if (id === 'tower') return [{ label: copy.value.chapters.tower.links.games, to: '/games', icon: 'i-lucide-gamepad-2', primary: true }];
  if (id === 'games') {
    return [
      { label: copy.value.chapters.games.links.games, to: '/games', icon: 'i-lucide-gamepad-2', primary: true },
      { label: copy.value.chapters.games.links.commands, to: '/commands', icon: 'i-lucide-terminal' },
    ];
  }
  if (id === 'economy') {
    return [
      { label: copy.value.chapters.economy.links.economy, to: '/economy', icon: 'i-lucide-coins', primary: true },
      { label: copy.value.chapters.economy.links.achievements, to: '/achievements', icon: 'i-lucide-award' },
    ];
  }
  return [
    { label: copy.value.chapters.community.links.viewers, to: '/viewers', icon: 'i-lucide-users', primary: true },
    { label: copy.value.chapters.community.links.commands, to: '/commands', icon: 'i-lucide-terminal' },
  ];
});
</script>

<template>
  <div class="flex min-w-0 flex-col gap-6">
    <!-- Заголовок и счётчик шагов -->
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div class="flex min-w-0 flex-col gap-1.5">
        <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ copy.title }}</h1>
        <p class="max-w-2xl text-sm leading-relaxed text-muted">{{ copy.subtitle }}</p>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <span class="rounded-lg border border-default bg-elevated/60 px-3 py-1.5 font-mono text-xs font-medium text-highlighted tabular-nums">
          {{ stepLabel }}
        </span>
      </div>
    </div>

    <!-- Навигация по главам: на узком экране скроллится внутри полосы без скролла страницы -->
    <nav
      class="flex w-full max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      :aria-label="copy.chaptersAria"
    >
      <UButton
        v-for="(chapter, index) in CHAPTERS"
        :key="chapter.id"
        size="md"
        :icon="chapter.icon"
        v-bind="choiceProps(index === activeIndex)"
        class="min-h-11 shrink-0 whitespace-nowrap sm:min-h-0"
        :aria-current="index === activeIndex ? 'step' : undefined"
        @click="goTo(index)"
      >
        <span class="font-mono text-xs tabular-nums opacity-80">{{ String(index + 1).padStart(2, '0') }}</span>
        <span>{{ copy.chapters[chapter.id].short }}</span>
      </UButton>
    </nav>

    <!-- Карточка-слайдер -->
    <section
      class="relative min-w-0 overflow-hidden rounded-2xl border border-default bg-elevated/40"
      aria-live="polite"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <!-- Невидимые якоря для глав: при прямой загрузке /guide#games Vue Router не ругается на отсутствие элемента -->
      <span
        v-for="chapter in CHAPTERS"
        :id="chapter.id"
        :key="`anchor-${chapter.id}`"
        class="pointer-events-none absolute -top-20"
        aria-hidden="true"
      />
      <!-- Тонкая верхняя линия-блик в стиле Fox Glass -->
      <div class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" aria-hidden="true" />
      <div class="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-primary/12 blur-3xl" aria-hidden="true" />

      <div class="relative grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:gap-8 lg:p-8">
        <!-- Левая колонка: текст главы -->
        <div class="flex min-h-[420px] min-w-0 flex-col justify-between gap-6 lg:col-span-7 lg:min-h-0">
          <div class="flex min-w-0 flex-col gap-4">
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                <UIcon :name="activeChapter.icon" class="size-4.5" />
              </span>
              <span class="font-mono text-xs font-medium text-muted tabular-nums">
                {{ String(activeIndex + 1).padStart(2, '0') }} · #{{ activeChapter.id }}
              </span>
            </div>

            <div class="flex flex-col gap-2">
              <h2 class="text-xl font-semibold text-highlighted sm:text-2xl">
                {{ currentText.title }}
              </h2>
              <p class="max-w-xl text-sm leading-relaxed text-muted">
                {{ currentText.lead }}
              </p>
            </div>

            <ul class="flex flex-col gap-2.5">
              <li
                v-for="(point, idx) in currentText.points"
                :key="idx"
                class="flex items-start gap-2.5 text-sm leading-relaxed text-default"
              >
                <UIcon name="i-lucide-check" class="mt-1 size-4 shrink-0 text-primary" />
                <span class="min-w-0">{{ point }}</span>
              </li>
            </ul>
          </div>

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <UButton
              v-for="action in currentActions"
              :key="action.to"
              :to="action.to"
              :icon="action.icon"
              :color="action.primary ? 'primary' : 'neutral'"
              :variant="action.primary ? 'solid' : 'subtle'"
              size="md"
              trailing-icon="i-lucide-arrow-right"
              class="min-h-11 sm:min-h-0"
            >
              {{ action.label }}
            </UButton>
          </div>
        </div>

        <!-- Правая колонка: визуальная рамка Fox Glass (под самую высокую главу «Башня», чтобы точки внизу не прыгали) -->
        <div class="flex min-w-0 flex-col justify-center lg:col-span-5">
          <div class="relative flex min-h-[365px] min-w-0 flex-col justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0d1016]/85 p-4 shadow-inner lg:min-h-[435px]">
            <!-- Глава 1: Обзор -->
            <div
              v-if="visited.has('overview')"
              class="flex min-w-0 flex-col gap-3"
              :class="activeChapter.id === 'overview' ? 'relative' : 'pointer-events-none invisible absolute inset-4 opacity-0'"
              :aria-hidden="activeChapter.id !== 'overview'"
            >
              <div class="grid grid-cols-2 gap-2.5">
                <div class="rounded-lg border border-white/10 bg-white/[0.04] p-3">
                  <p class="text-xs text-muted">{{ copy.viewersLabel }}</p>
                  <p class="mt-1 font-mono text-xl font-semibold text-highlighted tabular-nums">
                    {{ displayViewersCount > 0 ? num(displayViewersCount) : '—' }}
                  </p>
                </div>
                <div class="rounded-lg border border-white/10 bg-white/[0.04] p-3">
                  <p class="text-xs text-muted">{{ copy.circulationLabel }}</p>
                  <p class="mt-1 font-mono text-xl font-semibold text-highlighted tabular-nums">
                    {{ economy && economy.circulation > 0 ? num(economy.circulation) : '—' }}
                  </p>
                </div>
              </div>
              <div class="flex flex-col gap-2">
                <div class="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-highlighted">
                  <UIcon name="i-lucide-zap" class="size-4 shrink-0 text-warning" />
                  <span class="min-w-0 truncate font-medium">{{ copy.chapters.overview.chipBoost }}</span>
                </div>
                <div class="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-highlighted">
                  <UIcon name="i-lucide-music" class="size-4 shrink-0 text-primary" />
                  <span class="min-w-0 truncate font-mono text-xs sm:text-sm">{{ copy.chapters.overview.chipRadio }}</span>
                </div>
              </div>
              <p class="flex items-center gap-1.5 text-xs text-muted">
                <span class="size-1.5 rounded-full" :class="hasLiveEconomy || hasLiveViewers ? 'bg-success' : 'bg-neutral-500'" />
                {{ hasLiveEconomy || hasLiveViewers ? copy.liveDataNote : copy.fallbackNote }}
              </p>
            </div>

            <!-- Глава 2: Герои (все 3 реальных портрета) -->
            <div
              v-if="visited.has('heroes')"
              class="flex min-w-0 flex-col gap-3"
              :class="activeChapter.id === 'heroes' ? 'relative' : 'pointer-events-none invisible absolute inset-4 opacity-0'"
              :aria-hidden="activeChapter.id !== 'heroes'"
            >
              <div class="grid grid-cols-3 gap-2">
                <NuxtLink
                  v-for="hero in getShopHeroes()"
                  :key="hero.id"
                  :to="{ path: '/heroes', hash: `#${hero.id}` }"
                  class="group flex min-w-0 flex-col items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] p-2 text-center transition-colors hover:border-primary/50"
                >
                  <div class="aspect-square w-full overflow-hidden rounded-md bg-black/30" style="contain: layout paint">
                    <div
                      class="size-full transition-transform duration-200 motion-reduce:transition-none"
                      :class="hero.portrait ? 'scale-165 group-hover:scale-180' : 'scale-125 group-hover:scale-135'"
                      :style="buildPortraitStyle(hero)"
                      aria-hidden="true"
                    />
                  </div>
                  <span class="max-w-full truncate text-xs font-semibold text-highlighted">{{ hero.name }}</span>
                  <span class="inline-flex items-center gap-1 font-mono text-xs tabular-nums" :class="hero.price ? 'text-warning' : 'text-success'">
                    <UIcon v-if="hero.price" name="i-lucide-coins" class="size-3 shrink-0" />
                    {{ hero.price ? num(hero.price) : copy.free }}
                  </span>
                </NuxtLink>
              </div>
              <p class="text-center font-mono text-xs text-muted tabular-nums">
                {{ fill(copy.maxLevel, { n: 50 }) }}
              </p>
            </div>

            <!-- Глава 3: Башня и 9 боссов (реальные спрайты из public/assets/bosses/) -->
            <div
              v-if="visited.has('tower')"
              class="flex min-w-0 flex-col gap-3"
              :class="activeChapter.id === 'tower' ? 'relative' : 'pointer-events-none invisible absolute inset-4 opacity-0'"
              :aria-hidden="activeChapter.id !== 'tower'"
            >
              <div class="grid grid-cols-3 gap-2">
                <div
                  v-for="item in towerBosses"
                  :key="item.boss.id"
                  class="flex min-w-0 flex-col items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-center"
                  :title="`${item.boss.name} · ${fill(copy.floorBadge, { n: item.floor })}`"
                >
                  <div class="relative aspect-[7/6] w-full overflow-hidden rounded bg-black/35" style="contain: layout paint">
                    <img
                      :src="`/assets/bosses/${item.boss.id}/portrait.webp`"
                      :alt="item.boss.name"
                      width="210"
                      height="180"
                      decoding="async"
                      class="size-full scale-125 object-contain"
                    >
                    <span class="absolute top-1 left-1 rounded bg-black/75 px-1.5 py-0.5 font-mono text-xs leading-none font-medium text-highlighted tabular-nums">
                      F{{ item.floor }}
                    </span>
                  </div>
                  <span class="w-full truncate text-xs text-muted">{{ item.boss.name }}</span>
                </div>
              </div>
            </div>

            <!-- Глава 4: Дуэли и мини-игры -->
            <div
              v-if="visited.has('games')"
              class="flex min-w-0 flex-col gap-3"
              :class="activeChapter.id === 'games' ? 'relative' : 'pointer-events-none invisible absolute inset-4 opacity-0'"
              :aria-hidden="activeChapter.id !== 'games'"
            >
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div
                  v-for="tile in miniGameTiles"
                  :key="tile.cmd"
                  class="flex min-w-0 items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5"
                  :class="tile.cmd === '!lottery' && 'sm:col-span-2'"
                >
                  <span class="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
                    <UIcon :name="tile.icon" class="size-4" />
                  </span>
                  <div class="flex min-w-0 flex-col">
                    <span class="font-mono text-xs font-semibold text-highlighted">{{ tile.cmd }}</span>
                    <span class="truncate text-xs text-muted">{{ tile.label }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Глава 5: Экономика, обмен баллов и стрики -->
            <div
              v-if="visited.has('economy')"
              class="flex min-w-0 flex-col gap-3"
              :class="activeChapter.id === 'economy' ? 'relative' : 'pointer-events-none invisible absolute inset-4 opacity-0'"
              :aria-hidden="activeChapter.id !== 'economy'"
            >
              <div class="grid grid-cols-2 gap-2">
                <div class="rounded-lg border border-white/10 bg-white/[0.04] p-2.5">
                  <p class="text-xs text-muted">{{ copy.circulationLabel }}</p>
                  <p class="mt-0.5 font-mono text-base font-semibold text-highlighted tabular-nums">
                    {{ economy ? num(economy.circulation) : '—' }}
                  </p>
                </div>
                <div class="rounded-lg border border-white/10 bg-white/[0.04] p-2.5">
                  <p class="text-xs text-muted">{{ copy.earned30Label }}</p>
                  <p class="mt-0.5 font-mono text-base font-semibold text-success tabular-nums">
                    {{ economy ? num(economy.summary.earned) : '—' }}
                  </p>
                </div>
              </div>

              <div class="flex flex-col gap-1.5">
                <p class="text-xs font-medium text-muted">{{ copy.exchangeTitle }}</p>
                <div
                  v-for="tier in exchangeTiers"
                  :key="tier.title"
                  class="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
                >
                  <span class="min-w-0 truncate font-medium text-highlighted">{{ tier.title }}</span>
                  <span class="shrink-0 font-mono text-muted tabular-nums">
                    {{ fill(copy.pointsArrow, { points: num(tier.points), coins: num(tier.coins) }) }}
                  </span>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/10 px-3 py-2 text-xs">
                <span class="font-medium text-highlighted">{{ copy.streaksTitle }}</span>
                <span class="font-mono text-primary tabular-nums">{{ copy.streaksValue }}</span>
              </div>
            </div>

            <!-- Глава 6: Общий пул зрителей -->
            <div
              v-if="visited.has('community')"
              class="flex min-w-0 flex-col gap-3"
              :class="activeChapter.id === 'community' ? 'relative' : 'pointer-events-none invisible absolute inset-4 opacity-0'"
              :aria-hidden="activeChapter.id !== 'community'"
            >
              <div class="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5">
                <span class="text-xs text-muted">{{ copy.viewersLabel }}</span>
                <span class="font-mono text-lg font-semibold text-highlighted tabular-nums">
                  {{ displayViewersCount > 0 ? num(displayViewersCount) : '—' }}
                </span>
              </div>

              <div class="flex flex-col gap-1.5">
                <p class="text-xs font-medium text-muted">{{ copy.topPreviewTitle }}</p>
                <ol v-if="topViewers.length" class="flex flex-col gap-1.5">
                  <li
                    v-for="(viewer, idx) in topViewers"
                    :key="viewer.username"
                    class="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm"
                  >
                    <span class="w-4 font-mono text-xs text-muted tabular-nums">{{ idx + 1 }}</span>
                    <NuxtLink
                      :to="`/u/${encodeURIComponent(viewer.username)}`"
                      class="min-w-0 flex-1 truncate font-medium text-highlighted transition-colors hover:text-primary hover:underline"
                    >
                      {{ viewer.username }}
                    </NuxtLink>
                    <span class="shrink-0 font-mono text-xs font-semibold text-warning tabular-nums">{{ num(viewer.coins) }}</span>
                  </li>
                </ol>
                <p v-else class="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-3 text-xs text-muted">
                  {{ copy.fallbackTopEmpty }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Нижняя панель управления слайдером -->
      <div class="relative flex items-center justify-between gap-2 border-t border-default bg-default/40 px-3 py-3 sm:gap-3 sm:px-6">
        <UButton
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="subtle"
          size="md"
          :disabled="activeIndex === 0"
          class="min-h-11 min-w-11 shrink-0 justify-center sm:min-h-0 sm:min-w-0"
          :aria-label="copy.prev"
          @click="prev"
        >
          <span class="hidden sm:inline">{{ copy.prev }}</span>
        </UButton>

        <div class="flex min-w-0 flex-1 flex-col items-center gap-1">
          <div class="flex items-center gap-1 sm:gap-1.5" role="tablist" :aria-label="copy.chaptersAria">
            <button
              v-for="(chapter, index) in CHAPTERS"
              :key="chapter.id"
              type="button"
              role="tab"
              :aria-selected="index === activeIndex"
              :aria-label="fill(copy.dotsAria, { n: index + 1 })"
              class="flex h-7 items-center px-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              @click="goTo(index)"
            >
              <span
                class="block h-2 rounded-full transition-[width,background-color,box-shadow] duration-200 ease-out"
                :class="index === activeIndex ? 'w-6 bg-primary shadow-[0_0_8px_var(--ui-primary)]' : 'w-2 bg-white/25 hover:bg-white/45'"
              />
            </button>
          </div>
          <span class="font-mono text-xs text-muted tabular-nums">
            {{ stepLabel }}<span class="hidden sm:inline"> · {{ copy.swipeHint }}</span>
          </span>
        </div>

        <UButton
          trailing-icon="i-lucide-chevron-right"
          color="neutral"
          variant="subtle"
          size="md"
          :disabled="activeIndex === chapterCount - 1"
          class="min-h-11 min-w-11 shrink-0 justify-center sm:min-h-0 sm:min-w-0"
          :aria-label="copy.next"
          @click="next"
        >
          <span class="hidden sm:inline">{{ copy.next }}</span>
        </UButton>
      </div>
    </section>
  </div>
</template>
