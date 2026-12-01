<script setup lang="ts">
// Герои и магазин: все герои с ценами и характеристиками по уровням, как купить и надеть, цена фрукта роста.
import { getHeroStats, HEROES } from '#shared/heroes';
import { FRUIT_PRICE_PER_LEVEL, fruitPrice } from '#shared/tower';
import { buildPortraitStyle } from '~/utils/heroPortrait';

definePageMeta({ layout: 'site' });
useHead({ title: 'Герои и магазин' });

const { info, load } = usePublicInfo();
onMounted(load);
const prefix = computed(() => info.value?.prefix ?? '!');

const heroes = HEROES.map((hero) => ({
  ...hero,
  first: getHeroStats(hero.id, 1),
  last: getHeroStats(hero.id, hero.maxLevel),
}));
const stats = [
  { key: 'health', label: 'Здоровье', icon: 'i-lucide-heart' },
  { key: 'attack', label: 'Атака', icon: 'i-lucide-sword' },
  { key: 'defense', label: 'Защита', icon: 'i-lucide-shield' },
  { key: 'speed', label: 'Скорость', icon: 'i-lucide-zap' },
] as const;
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-xl font-semibold text-highlighted">Герои и магазин</h1>
      <p class="text-sm text-muted">
        Герой ходит по низу экрана стрима и дерётся в башне. Новый зритель получает бесплатного героя, остальных
        покупают за монеты.
      </p>
    </div>

    <UCard>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">Как это работает</h2>
      </template>
      <ul class="list-disc space-y-1 pl-5 text-sm">
        <li><code>{{ prefix }}shop</code> показывает витрину героев на стриме.</li>
        <li><code>{{ prefix }}buy hero &lt;имя&gt;</code> покупает героя, <code>{{ prefix }}use hero &lt;имя&gt;</code> делает его активным.</li>
        <li>
          <code>{{ prefix }}buy fruit</code>: активный герой получает +1 уровень. Цена {{ FRUIT_PRICE_PER_LEVEL }} монет
          на текущий уровень (с 1 на 2 уровень {{ fruitPrice(1) }}, со 2 на 3 {{ fruitPrice(2) }}).
        </li>
        <li>Опыт герою дают бои в башне, сообщения в чате его уровень не повышают.</li>
      </ul>
    </UCard>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 *:h-full">
      <UCard v-for="hero in heroes" :key="hero.id">
        <div class="flex flex-col gap-3">
          <div class="flex items-center gap-3">
            <!-- Увеличено: на листе героя вокруг фигуры много пустого поля -->
            <div class="size-20 shrink-0 overflow-hidden rounded-lg bg-elevated/50">
              <div class="size-full scale-175" :style="buildPortraitStyle(hero)" role="img" :aria-label="hero.name" />
            </div>
            <div class="min-w-0">
              <h3 class="truncate text-lg font-semibold text-highlighted">{{ hero.name }}</h3>
              <UBadge color="neutral" variant="subtle">{{ hero.price ? `${hero.price} монет` : 'бесплатно' }}</UBadge>
              <div class="mt-1 text-xs text-muted">Уровень 1 → {{ hero.maxLevel }}</div>
            </div>
          </div>
          <dl class="grid gap-y-1 text-sm">
            <div v-for="stat in stats" :key="stat.key" class="flex items-center justify-between gap-2">
              <dt class="flex items-center gap-1.5 text-muted">
                <UIcon :name="stat.icon" class="size-4" />{{ stat.label }}
              </dt>
              <dd class="whitespace-nowrap tabular-nums">
                {{ hero.first[stat.key] }}<template v-if="stat.key !== 'speed'"> → {{ hero.last[stat.key] }}</template>
              </dd>
            </div>
          </dl>
        </div>
      </UCard>
    </div>
  </div>
</template>
