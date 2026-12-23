<script setup lang="ts">
// Превью всех карточек-подсказок Fox Glass (`widget:tips`), на стрим не влияет.
import { BOSSES } from '#shared/bosses';
import { HEROES } from '#shared/heroes';
import {
  OVERLAY_TIPS,
  TIP_SHOW_MS,
  createShuffleBag,
  formatBossTip,
  formatHeroTip,
  formatTipNumber,
  type OverlayTip,
  type ResolvedCatalogEntry,
} from '#shared/tips';
import type { PublicEconomy } from '#shared/viewerSite';

useHead({ title: 'Карточки-подсказки · fox-sphere', bodyAttrs: { class: 'bg-bg' } });

type BackdropMode = 'dark' | 'scene' | 'light';
const backdrop = ref<BackdropMode>('scene');

const backdropClass = computed(() => {
  if (backdrop.value === 'light') return 'bg-zinc-200';
  if (backdrop.value === 'dark') return 'bg-zinc-950';
  return 'bg-[radial-gradient(circle_at_25%_20%,rgba(90,115,155,0.45),transparent_55%),radial-gradient(circle_at_80%_75%,rgba(145,105,65,0.35),transparent_50%),linear-gradient(135deg,#171b24_0%,#252c38_50%,#14161c_100%)]';
});

const liveStats = ref({ holders: 128, circulation: 54320, loadedFromApi: false });

onMounted(async () => {
  try {
    const data = await $fetch<PublicEconomy>('/api/public/economy', { query: { period: '30' } });
    if (data.holders > 0 || data.circulation > 0) {
      liveStats.value = { holders: data.holders, circulation: data.circulation, loadedFromApi: true };
    }
  } catch {
    // Оставляем тестовые цифры для превью
  }
});

const commandTips = computed(() => OVERLAY_TIPS.filter((tip) => tip.kind === 'command'));
const liveTips = computed(() => OVERLAY_TIPS.filter((tip) => tip.kind === 'live'));
const siteTips = computed(() => OVERLAY_TIPS.filter((tip) => tip.kind === 'site'));
const heroCatalogTip = OVERLAY_TIPS.find((tip): tip is Extract<OverlayTip, { kind: 'catalog' }> => tip.id === 'catalog-hero')!;
const bossCatalogTip = OVERLAY_TIPS.find((tip): tip is Extract<OverlayTip, { kind: 'catalog' }> => tip.id === 'catalog-boss')!;

const heroEntries = computed(() => HEROES.map((hero) => formatHeroTip(hero)));
const bossEntries = computed(() => BOSSES.map((boss) => formatBossTip(boss)));

// Интерактивная проверка shuffle bag + анимации полоски времени
const demoBag = createShuffleBag(OVERLAY_TIPS);
const demoHeroBag = createShuffleBag(HEROES);
const demoBossBag = createShuffleBag(BOSSES);

const demoCard = ref<{ key: number; tip: OverlayTip; entry?: ResolvedCatalogEntry | null; value?: string | null } | null>(null);
let demoSeq = 0;
let demoTimer: ReturnType<typeof setTimeout> | undefined;

const playNextDemo = () => {
  const tip = demoBag.next();
  if (!tip) return;

  let entry: ResolvedCatalogEntry | null = null;
  let value: string | null = null;
  if (tip.kind === 'catalog') {
    if (tip.source === 'heroes') {
      const hero = demoHeroBag.next();
      entry = hero ? formatHeroTip(hero) : null;
    } else {
      const boss = demoBossBag.next();
      entry = boss ? formatBossTip(boss) : null;
    }
  } else if (tip.kind === 'live') {
    value = formatTipNumber(liveStats.value[tip.metric]);
  }

  const key = ++demoSeq;
  demoCard.value = { key, tip, entry, value };

  clearTimeout(demoTimer);
  demoTimer = setTimeout(() => {
    if (demoCard.value?.key === key) {
      demoCard.value = null;
    }
  }, TIP_SHOW_MS);
};

onBeforeUnmount(() => clearTimeout(demoTimer));
</script>

<template>
  <div class="min-h-screen bg-bg text-text-main">
    <main class="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">Карточки-подсказки (`/dev/tips`)</h1>
          <p class="mt-1 text-sm text-text-second">
            Превью всех 4 шаблонов <code>widget:tips</code>. На стрим не влияет.
            Живые цифры:
            {{ liveStats.loadedFromApi ? 'из /api/public/economy' : 'тестовый fallback (база пуста или недоступна)' }}.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="mode in (['scene', 'dark', 'light'] as const)"
            :key="mode"
            type="button"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition"
            :class="backdrop === mode ? 'border-amber-300/60 bg-amber-300/15 text-amber-100' : 'border-line bg-card text-text-second hover:bg-line'"
            @click="backdrop = mode"
          >
            {{ mode === 'scene' ? 'Фон игры' : mode === 'dark' ? 'Тёмный' : 'Светлый' }}
          </button>

          <button
            type="button"
            class="cursor-pointer rounded-lg border border-amber-300/60 bg-amber-300/20 px-4 py-1.5 text-sm font-medium text-amber-100 hover:bg-amber-300/30"
            @click="playNextDemo"
          >
            Показать следующую (7.5 с)
          </button>
        </div>
      </header>

      <!-- Интерактивный прогон shuffle bag -->
      <section class="rounded-2xl border border-line p-6" :class="backdropClass">
        <div class="mb-3 flex items-center justify-between gap-2">
          <h2 class="text-xs font-semibold tracking-wider uppercase" :class="backdrop === 'light' ? 'text-zinc-700' : 'text-zinc-300'">
            Интерактивный тест (shuffle bag + анимация)
          </h2>
          <span class="text-xs" :class="backdrop === 'light' ? 'text-zinc-600' : 'text-zinc-400'">
            Ширина на сцене: 356 px
          </span>
        </div>

        <div class="flex min-h-24 items-center justify-center">
          <div class="w-[356px]">
            <Transition name="music-fade" mode="out-in">
              <TipCard
                v-if="demoCard"
                :key="demoCard.key"
                :tip="demoCard.tip"
                :entry="demoCard.entry"
                :value="demoCard.value"
                :duration-ms="TIP_SHOW_MS"
              />
              <p v-else class="text-center text-sm" :class="backdrop === 'light' ? 'text-zinc-600' : 'text-zinc-400'">
                Нажми «Показать следующую (7.5 с)» для прогона.
              </p>
            </Transition>
          </div>
        </div>
      </section>

      <!-- Команды -->
      <section class="space-y-3 rounded-2xl border border-line p-6" :class="backdropClass">
        <h2 class="text-xs font-semibold tracking-wider uppercase" :class="backdrop === 'light' ? 'text-zinc-700' : 'text-zinc-300'">
          command ({{ commandTips.length }})
        </h2>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TipCard v-for="tip in commandTips" :key="tip.id" :tip="tip" />
        </div>
      </section>

      <!-- Живые цифры и сайт -->
      <section class="space-y-3 rounded-2xl border border-line p-6" :class="backdropClass">
        <h2 class="text-xs font-semibold tracking-wider uppercase" :class="backdrop === 'light' ? 'text-zinc-700' : 'text-zinc-300'">
          live &amp; site ({{ liveTips.length + siteTips.length }})
        </h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <TipCard
            v-for="tip in liveTips"
            :key="tip.id"
            :tip="tip"
            :value="formatTipNumber(liveStats[tip.metric])"
          />
          <TipCard v-for="tip in siteTips" :key="tip.id" :tip="tip" />
        </div>
      </section>

      <!-- Герои -->
      <section class="space-y-3 rounded-2xl border border-line p-6" :class="backdropClass">
        <h2 class="text-xs font-semibold tracking-wider uppercase" :class="backdrop === 'light' ? 'text-zinc-700' : 'text-zinc-300'">
          catalog · heroes ({{ heroEntries.length }})
        </h2>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TipCard v-for="entry in heroEntries" :key="entry.id" :tip="heroCatalogTip" :entry="entry" />
        </div>
      </section>

      <!-- Боссы -->
      <section class="space-y-3 rounded-2xl border border-line p-6" :class="backdropClass">
        <h2 class="text-xs font-semibold tracking-wider uppercase" :class="backdrop === 'light' ? 'text-zinc-700' : 'text-zinc-300'">
          catalog · bosses ({{ bossEntries.length }})
        </h2>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TipCard v-for="entry in bossEntries" :key="entry.id" :tip="bossCatalogTip" :entry="entry" />
        </div>
      </section>
    </main>
  </div>
</template>
