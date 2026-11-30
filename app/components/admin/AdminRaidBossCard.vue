<script setup lang="ts">
// Рейд-босс: вызвать, остановить, проверить на придуманных бойцах, включить автозапуск и создать награду за баллы.
// Сам бой идёт на оверлее, здесь только пульт.
import type { AdminStreamState } from '#shared/admin';
import { RAID_BOSS_CONFIG } from '#shared/raidBoss';

const props = defineProps<{ state: AdminStreamState | null }>();
const emit = defineEmits<{ changed: [] }>();

const { act } = useAdminApi();
const busy = ref(false);
const fighters = ref(8);

const boss = computed(() => props.state?.raidBoss ?? null);
const validFighters = computed(
  () =>
    Number.isInteger(fighters.value) &&
    fighters.value >= RAID_BOSS_CONFIG.TEST_FIGHTERS_MIN &&
    fighters.value <= RAID_BOSS_CONFIG.TEST_FIGHTERS_MAX,
);
const timerHours = RAID_BOSS_CONFIG.TIMER_AFTER_MS / 3_600_000;

const send = async (body: Record<string, unknown>, done: string) => {
  busy.value = true;
  if (await act('/api/admin/raid-boss', body, done)) emit('changed');
  busy.value = false;
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-semibold text-highlighted">Рейд-босс</h2>
          <AdminFeatureBadges id="raid-boss" />
        </div>
        <UBadge v-if="boss?.active" color="warning" variant="subtle" size="lg">на арене</UBadge>
        <UBadge v-else color="neutral" variant="subtle" size="lg">нет</UBadge>
      </div>
    </template>

    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap gap-2">
        <UButton
          size="xl"
          icon="i-lucide-skull"
          :disabled="!state || boss?.active"
          :loading="busy"
          @click="send({ action: 'start' }, 'Босс вызван')"
        >
          Вызвать босса
        </UButton>
        <UButton
          size="xl"
          color="neutral"
          variant="subtle"
          icon="i-lucide-square"
          :disabled="!boss?.active || busy"
          @click="send({ action: 'stop' }, 'Босс остановлен')"
        >
          Остановить
        </UButton>
      </div>

      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <UInputNumber
            v-model="fighters"
            :min="RAID_BOSS_CONFIG.TEST_FIGHTERS_MIN"
            :max="RAID_BOSS_CONFIG.TEST_FIGHTERS_MAX"
            size="lg"
            class="w-36"
            aria-label="Придуманных бойцов"
          />
          <UButton
            size="lg"
            color="neutral"
            variant="subtle"
            icon="i-lucide-flask-conical"
            :disabled="!state || !validFighters || boss?.active"
            :loading="busy"
            @click="send({ action: 'test', fighters }, `Проверка: ${fighters} бойцов`)"
          >
            Проверить
          </UButton>
        </div>
        <p class="text-sm text-muted">
          Проверка — настоящий бой на придуманных бойцах: на оверлее всё как в жизни, но ни монет, ни опыта, ни ачивок, ни
          сообщений в чат.
        </p>
      </div>

      <div class="flex flex-col gap-3 border-t border-default pt-4">
        <USwitch
          :model-value="boss?.auto ?? false"
          :disabled="!state || busy"
          label="Босс за рейд"
          :description="`Рейд от ${RAID_BOSS_CONFIG.MIN_RAID_VIEWERS} зрителей вызывает босса сам. Только на боевом канале.`"
          @update:model-value="send({ action: 'settings', auto: $event }, $event ? 'Босс за рейд включён' : 'Босс за рейд выключен')"
        />
        <USwitch
          :model-value="boss?.timer ?? false"
          :disabled="!state || busy"
          label="Раз за стрим"
          :description="`Через ${timerHours} ч эфира босс выходит сам, один раз за стрим. Только на боевом канале.`"
          @update:model-value="send({ action: 'settings', timer: $event }, $event ? 'Босс раз за стрим включён' : 'Босс раз за стрим выключен')"
        />
      </div>

      <div class="flex flex-col gap-2 border-t border-default pt-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-medium text-highlighted">Награда за баллы</span>
          <UBadge v-if="boss?.rewardId" color="success" variant="subtle">создана</UBadge>
          <UBadge v-else color="neutral" variant="subtle">нет</UBadge>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-if="!boss?.rewardId"
            size="lg"
            icon="i-lucide-gift"
            :disabled="!state?.botEnabled || busy"
            @click="send({ action: 'reward', op: 'create' }, 'Награда создана на Twitch')"
          >
            Создать за {{ boss?.rewardCost ?? RAID_BOSS_CONFIG.POINTS_COST }} баллов
          </UButton>
          <UButton
            v-else
            size="lg"
            color="neutral"
            variant="subtle"
            icon="i-lucide-trash-2"
            :disabled="busy"
            @click="send({ action: 'reward', op: 'remove' }, 'Награда удалена')"
          >
            Удалить награду
          </UButton>
        </div>
        <p class="text-sm text-muted">
          Награду создаёт сам бот (Twitch даёт возвращать баллы только за награды, созданные приложением). Если в бой не
          вступит {{ RAID_BOSS_CONFIG.MIN_PARTICIPANTS }} зрителя или стример остановит босса, баллы вернутся. Цену и
          картинку можно поменять на Twitch в панели управления каналом.
        </p>
      </div>
    </div>
  </UCard>
</template>
