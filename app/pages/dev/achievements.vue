<script setup lang="ts">
// Превью ачивок: все значки по ступеням, пример карточки профиля и кнопка «отправить на оверлей»
// (событие dev:profile, нужен запущенный бот с DEV_EVENTS). В базу ничего не пишет.
import { ACHIEVEMENT_CATEGORIES } from '#shared/achievements';
import type { ProfileShowPayload } from '#shared/events';
import { achievementRarityLabel } from '~/utils/achievements';
import { PROFILE_SAMPLE, PROFILE_SPARSE } from '~/utils/profileSample';

useHead({ title: 'Ачивки: превью' });

const { $socket } = useNuxtApp();
const status = ref('');
onMounted(() => $socket.connect());
onBeforeUnmount(() => $socket.disconnect());

const RARITIES = [1, 2, 3, 4, 5];

// Группы по смыслу: так видно, какие ачивки к чему относятся
const GROUPS: readonly { title: string; ids: readonly string[] }[] = [
  { title: 'Рулетка', ids: ['jackpot', 'prize1000', 'prize500', 'spins'] },
  { title: 'Башня', ids: ['tower-floor', 'tower-boss', 'hero-level', 'tower-squad'] },
  { title: 'Дуэли и бот', ids: ['duel-wins', 'duels-played', 'duel-stronger', 'bot-wins', 'bot-streak'] },
  {
    title: 'Рейд-босс',
    ids: ['boss-fights', 'boss-wins', 'boss-first', 'boss-last-hit', 'boss-mvp', 'boss-summoner', 'boss-crit', 'boss-squad'],
  },
];
const groups = GROUPS.map((group) => ({
  title: group.title,
  items: group.ids.flatMap((id) => ACHIEVEMENT_CATEGORIES.filter((category) => category.id === id)),
}));

const sample = PROFILE_SAMPLE;
const sparse = PROFILE_SPARSE;

const send = (payload: ProfileShowPayload) => {
  $socket.emit('dev:profile', payload, (result) => {
    status.value = result.ok ? 'отправлено' : `отклонено: ${result.reason ?? '?'}`;
  });
};
</script>

<template>
  <main class="min-h-screen bg-bg px-8 py-7 font-quicksand text-sticker-ink">
    <h1 class="text-2xl font-bold">Ачивки: превью</h1>

    <section v-for="group in groups" :key="group.title" class="mt-8">
      <h2 class="mb-3 text-xl font-bold">{{ group.title }}</h2>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(36rem,1fr))] gap-4">
        <article
          v-for="category in group.items"
          :key="category.id"
          class="rounded-2xl border-2 border-sticker-edge bg-sticker-body/60 p-4"
        >
          <h3 class="mb-3 text-base font-extrabold">{{ category.title }}</h3>
          <div class="grid grid-cols-5 gap-3">
            <div v-for="rarity in RARITIES" :key="rarity" class="flex flex-col items-center gap-2">
              <AchievementIcon :category="category.id" :rarity="rarity" class="size-24" />
              <span class="text-xs font-bold text-sticker-muted">{{ rarity }} · {{ achievementRarityLabel(rarity) }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <section class="mt-8">
      <h2 class="mb-3 text-xl font-bold">Карточка профиля</h2>
      <div class="flex flex-wrap items-start gap-6">
        <ProfileCard :profile="sample" />
        <ProfileCard :profile="sparse" />
      </div>
      <div class="mt-4 flex items-center gap-3">
        <button class="rounded-lg bg-sticker-track px-3 py-2 font-bold" @click="send(sample)">Показать на оверлее: полная</button>
        <button class="rounded-lg bg-sticker-track px-3 py-2 font-bold" @click="send(sparse)">Показать на оверлее: новичок</button>
        <span class="text-sm text-sticker-muted">{{ status }}</span>
      </div>
    </section>
  </main>
</template>
