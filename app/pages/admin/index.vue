<script setup lang="ts">
// Пульт эфира: буст XP, таймер, VIP-лотерея, тестовые алерты и карточки. Состояние бота обновляется раз в 3 с.
import type { AdminStreamState } from '#shared/admin';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const { leaveIfSignedOut } = useAdminApi();
const state = ref<AdminStreamState | null>(null);
const problem = ref('');
// Первая загрузка: до первого ответа показываем скелетоны, а не пустые карточки
const loaded = ref(false);

let timer: ReturnType<typeof setTimeout> | undefined;
let alive = true;
// Номер последнего запроса: опоздавший ответ не должен затереть более свежий
let latest = 0;

const refresh = async () => {
  clearTimeout(timer);
  const request = ++latest;
  try {
    const next = await $fetch<AdminStreamState>('/api/admin/stream/state');
    if (request !== latest) return;
    state.value = next;
    problem.value = '';
    loaded.value = true;
  } catch (error) {
    if (request !== latest || (await leaveIfSignedOut(error))) return;
    state.value = null;
    problem.value = adminErrorText(error);
    loaded.value = true;
  }
  if (alive) timer = setTimeout(refresh, 3000);
};

onMounted(refresh);
onBeforeUnmount(() => {
  alive = false;
  clearTimeout(timer);
});
</script>

<template>
  <AdminPage title="Пульт эфира" description="Всё, что нужно во время стрима: буст опыта, таймер, лотерея, рейд-босс и тестовые показы на сцене.">
    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      title="Нет связи с ботом"
      :description="problem"
      :actions="[{ label: 'Повторить', icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: refresh }]"
    />
    <UAlert
      v-else-if="state && !state.botEnabled"
      color="warning"
      variant="subtle"
      icon="i-lucide-power-off"
      title="Бот выключен (BOT_ENABLED)"
      description="Буст и тестовые показы работают, розыгрыш лотереи — нет."
    />

    <template v-if="!loaded">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-busy="true" aria-label="Загрузка">
        <USkeleton v-for="n in 6" :key="n" class="h-20 rounded-lg" />
      </div>
      <div class="grid gap-4 md:grid-cols-2">
        <USkeleton v-for="n in 2" :key="n" class="h-56 rounded-lg" />
      </div>
      <div class="grid gap-4 md:grid-cols-2">
        <USkeleton v-for="n in 4" :key="n" class="h-64 rounded-lg" />
      </div>
    </template>

    <template v-else>
      <AdminLiveStrip v-if="state" :state="state" />

      <!-- Одна сетка вместо двух полос: задачи и счётчик рядом, а буст и таймер сразу на первом экране -->
      <div class="grid gap-4 md:grid-cols-2 *:h-full">
        <AdminTaskCard :state="state" @changed="refresh" />
        <AdminCounterCard :state="state" @changed="refresh" />
      </div>

      <!-- Одна сетка вместо двух колонок: карточки в ряду одной высоты, без дыр -->
      <div class="grid gap-4 md:grid-cols-2 *:h-full">
        <AdminBoostCard :state="state" @changed="refresh" />
        <AdminTimerCard :state="state" @changed="refresh" />
        <AdminLotteryCard :state="state" @changed="refresh" />
        <AdminRaidBossCard :state="state" @changed="refresh" />
      </div>

      <AdminTestCard :disabled="!state" />
    </template>
  </AdminPage>
</template>
