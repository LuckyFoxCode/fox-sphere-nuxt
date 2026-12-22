<script setup lang="ts">
// Полоса «Сейчас в эфире»: одним взглядом, что включено — бот, буст, таймер, рейд-босс. Только показ,
// управление в карточках ниже. Остаток считается от абсолютного момента окончания, как в самих карточках.
import type { AdminStreamState } from '#shared/admin';
import { summarizeTasks } from '#shared/task';

const props = defineProps<{ state: AdminStreamState }>();

const now = ref(Date.now());
let ticker: ReturnType<typeof setInterval> | undefined;
onMounted(() => (ticker = setInterval(() => (now.value = Date.now()), 1000)));
onBeforeUnmount(() => clearInterval(ticker));

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

type Tone = 'on' | 'warn' | 'off';
type Tile = { id: string; icon: string; label: string; value: string; hint?: string; tone: Tone };

const tiles = computed<Tile[]>(() => {
  const { botEnabled, chatConnected, boost, timer, task, counter, raidBoss } = props.state;

  const bot: Tile = !botEnabled
    ? { id: 'bot', icon: 'i-lucide-bot', label: 'Бот', value: 'выключен', hint: 'BOT_ENABLED', tone: 'warn' }
    : chatConnected
      ? { id: 'bot', icon: 'i-lucide-bot', label: 'Бот', value: 'в чате', tone: 'on' }
      : { id: 'bot', icon: 'i-lucide-bot', label: 'Бот', value: 'не в чате', tone: 'warn' };

  const boostLeft = boost ? Math.max(0, Math.ceil((boost.expiresAt - now.value) / 1000)) : 0;
  const boostTile: Tile = boostLeft
    ? { id: 'boost', icon: 'i-lucide-zap', label: 'Буст XP', value: `×${boost?.multiplier}`, hint: `осталось ${clock(boostLeft)}`, tone: 'on' }
    : { id: 'boost', icon: 'i-lucide-zap', label: 'Буст XP', value: 'выключен', tone: 'off' };

  const timerMs = timer ? (timer.pausedLeftMs ?? timer.endsAt - now.value) : 0;
  const timerLeft = Math.max(0, Math.ceil(timerMs / 1000));
  const paused = timer?.pausedLeftMs !== undefined;
  const timerTile: Tile =
    timer && timerLeft
      ? { id: 'timer', icon: 'i-lucide-timer', label: 'Таймер', value: clock(timerLeft), hint: `«${timer.title}»${paused ? ', пауза' : ''}`, tone: paused ? 'warn' : 'on' }
      : { id: 'timer', icon: 'i-lucide-timer', label: 'Таймер', value: 'нет', tone: 'off' };

  const taskSummary = summarizeTasks(task);
  const taskTile: Tile = taskSummary.total > 0
    ? {
        id: 'task',
        icon: taskSummary.allDone ? 'i-lucide-check-circle-2' : 'i-lucide-list-todo',
        label: 'Задачи',
        value: `${taskSummary.done}/${taskSummary.total}`,
        hint: taskSummary.allDone ? 'все готовы' : taskSummary.active?.title,
        tone: 'on',
      }
    : { id: 'task', icon: 'i-lucide-list-todo', label: 'Задачи', value: 'нет', tone: 'off' };

  const counterTile: Tile = counter
    ? { id: 'counter', icon: 'i-lucide-hash', label: 'Счётчик', value: String(counter.value), hint: counter.label, tone: 'on' }
    : { id: 'counter', icon: 'i-lucide-hash', label: 'Счётчик', value: 'скрыт', tone: 'off' };

  const bossTile: Tile = raidBoss.active
    ? { id: 'boss', icon: 'i-lucide-skull', label: 'Рейд-босс', value: 'на арене', tone: 'warn' }
    : { id: 'boss', icon: 'i-lucide-skull', label: 'Рейд-босс', value: 'нет', hint: raidBoss.auto ? 'автозапуск включён' : undefined, tone: 'off' };

  return [bot, boostTile, timerTile, taskTile, counterTile, bossTile];
});

const DOT: Record<Tone, string> = { on: 'bg-success', warn: 'bg-warning', off: 'bg-accented' };
</script>

<template>
  <section aria-label="Сейчас в эфире" class="flex flex-col gap-2">
    <h2 class="text-sm font-semibold tracking-wide text-muted uppercase">Сейчас в эфире</h2>
    <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <li
        v-for="tile in tiles"
        :key="tile.id"
        class="flex items-center gap-3 rounded-lg border border-default bg-elevated/40 px-4 py-3"
      >
        <UIcon :name="tile.icon" class="size-6 shrink-0" :class="tile.tone === 'off' ? 'text-muted' : 'text-highlighted'" />
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 text-xs text-muted">
            <span class="size-2 rounded-full" :class="DOT[tile.tone]" aria-hidden="true" />
            {{ tile.label }}
          </div>
          <div class="truncate text-xl font-semibold tabular-nums" :class="tile.tone === 'off' ? 'text-muted' : 'text-highlighted'">
            {{ tile.value }}
          </div>
          <div v-if="tile.hint" class="truncate text-xs text-muted tabular-nums">{{ tile.hint }}</div>
        </div>
      </li>
    </ul>
  </section>
</template>
