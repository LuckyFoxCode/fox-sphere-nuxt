<script setup lang="ts">
// Рейд-босс: вызвать, остановить, проверить на придуманных бойцах, включить автозапуск и создать награду за баллы.
// Сам бой идёт на оверлее, здесь только пульт.
import type { AdminStreamState } from '#shared/admin';
import {
  getRaidBossModifier,
  RAID_BOSS_CONFIG,
  RAID_BOSS_MODIFIERS,
  RAID_BOSS_SMALL_SQUAD_BUFF,
  type RaidBossModifierId,
} from '#shared/raidBoss';

const props = defineProps<{ state: AdminStreamState | null }>();
const emit = defineEmits<{ changed: [] }>();

const { act } = useAdminApi();
const busy = ref(false);
const fighters = ref(8);
const showSettings = ref(false);

const boss = computed(() => props.state?.raidBoss ?? null);
const activeModifier = computed(() => getRaidBossModifier(boss.value?.modifier));
const validFighters = computed(
  () =>
    Number.isInteger(fighters.value) &&
    fighters.value >= RAID_BOSS_CONFIG.TEST_FIGHTERS_MIN &&
    fighters.value <= RAID_BOSS_CONFIG.TEST_FIGHTERS_MAX,
);
const timerHours = RAID_BOSS_CONFIG.TIMER_AFTER_MS / 3_600_000;

// Секунды до автозапуска; тикает каждую секунду, а не раз в 3 с обновления пульта
const now = ref(Date.now());
let clock: ReturnType<typeof setInterval> | undefined;
onMounted(() => (clock = setInterval(() => (now.value = Date.now()), 1000)));
onBeforeUnmount(() => clearInterval(clock));

const formatLeft = (total: number) => {
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours} ч ${String(minutes).padStart(2, '0')} мин` : `${minutes}:${seconds}`;
};

// Что написать под тумблером «Раз за стрим»
const timerLine = computed<{ icon: string; text: string; color: 'neutral' | 'warning' | 'success' | 'error' } | null>(() => {
  const status = boss.value?.timerStatus;
  if (!status || status.state === 'off') return null;
  if (status.state === 'unavailable')
    return { icon: 'i-lucide-circle-slash', text: 'Таймер работает только на боевом канале (в dev: RAID_BOSS_TIMER_TEST_MINUTES).', color: 'neutral' };
  if (status.state === 'offline')
    return { icon: 'i-lucide-radio', text: 'Ждёт эфира: отсчёт пойдёт со старта стрима.', color: 'neutral' };
  if (status.state === 'fired') return { icon: 'i-lucide-check', text: 'За этот стрим босс уже вызван.', color: 'success' };
  const left = Math.ceil((status.fireAt - now.value) / 1000);
  return {
    icon: 'i-lucide-hourglass',
    text: left > 0 ? `Босс выйдет через ${formatLeft(left)}.` : 'Время пришло: босс выйдет в ближайшую минуту.',
    color: 'warning',
  };
});

const send = async (body: Record<string, unknown>, done: string) => {
  busy.value = true;
  if (await act('/api/admin/raid-boss', body, done)) emit('changed');
  busy.value = false;
};

const selectModifier = (id: RaidBossModifierId) => {
  if (activeModifier.value.id === id) return;
  const mod = getRaidBossModifier(id);
  void send({ action: 'settings', modifier: id }, `Модификатор: ${mod.title.ru}`);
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
          color="error"
          variant="soft"
          icon="i-lucide-square"
          :disabled="!boss?.active || busy"
          @click="send({ action: 'stop' }, 'Босс остановлен')"
        >
          Остановить
        </UButton>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span class="text-muted">
          Режим:
          <strong class="font-medium text-highlighted">{{ activeModifier.title.ru }}</strong>
          <template v-if="activeModifier.id !== 'none'"> · {{ activeModifier.shortEffect.ru }}</template>
        </span>
        <UBadge v-if="activeModifier.id !== 'none'" color="info" variant="subtle">модификатор</UBadge>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          size="md"
          :icon="showSettings ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          @click="showSettings = !showSettings"
        >
          {{ showSettings ? 'Скрыть модификаторы, проверку и настройки' : 'Модификаторы, проверка и настройки' }}
        </UButton>
      </div>

      <div v-show="showSettings" class="flex flex-col gap-4 border-t border-default pt-4">
        <div class="flex flex-col gap-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-sm font-medium text-highlighted">Модификатор боя</span>
            <AdminFeatureBadges id="raid-boss-modifiers" />
          </div>
          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="mod in RAID_BOSS_MODIFIERS"
              :key="mod.id"
              v-bind="choiceProps(activeModifier.id === mod.id)"
              size="md"
              :disabled="!state || busy"
              @click="selectModifier(mod.id)"
            >
              {{ mod.title.ru }}
            </UButton>
          </div>
          <p class="text-sm text-muted">
            {{ activeModifier.description.ru }}. Авто-бафф «{{ RAID_BOSS_SMALL_SQUAD_BUFF.title.ru }}» ({{ RAID_BOSS_SMALL_SQUAD_BUFF.description.ru }}) включается сам при 2–{{ RAID_BOSS_CONFIG.SMALL_SQUAD }} бойцах.
          </p>
        </div>

        <div class="flex flex-col gap-2 border-t border-default pt-4">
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
          <UAlert
            v-if="timerLine"
            :color="timerLine.color"
            variant="subtle"
            :icon="timerLine.icon"
            :title="timerLine.text"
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
              color="neutral"
              variant="subtle"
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
    </div>
  </UCard>
</template>
