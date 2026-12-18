<script setup lang="ts">
// Башня героев на странице «Игры»: только показ. Бонус меняется сам по календарю, все числа берутся
// из shared/tower.ts и shared/towerBonus.ts, поэтому после правки баланса здесь ничего менять не надо.
import { getBossById } from '#shared/bosses';
import type { CodeCommandName } from '#shared/commands';
import { BOSS_FLOORS, floorCoins, floorXp, lossXp, TOWER_CONFIG, TOWER_FLOORS } from '#shared/tower';
import { BONUS_PERIOD_DAYS, currentBonus, nextBonusChange, TOWER_BONUSES } from '#shared/towerBonus';
import { fill, INTL_LOCALES, type SiteLocale } from '#shared/siteLocale';
import { TOWER_TEXT } from '#shared/siteText/games';

// locale — язык сайта для зрителей; админка не передаёт его и остаётся русской
const props = withDefaults(
  defineProps<{ prefix: string; links: readonly { label: string; to: string; icon: string }[]; locale?: SiteLocale }>(),
  { locale: 'ru' },
);
const t = computed(() => TOWER_TEXT[props.locale]);
const formatNumber = (value: number): string => new Intl.NumberFormat(INTL_LOCALES[props.locale]).format(value);

const commands: CodeCommandName[] = ['tower'];

const now = ref(new Date());
// Бонус сменится в полночь, а страница может висеть открытой сутками
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => (timer = setInterval(() => (now.value = new Date()), 60_000)));
onBeforeUnmount(() => clearInterval(timer));

const formatDay = (date: Date): string =>
  date.toLocaleDateString(INTL_LOCALES[props.locale], { day: 'numeric', month: 'long' });
// Название и описание бонуса на языке сайта; русский берётся из shared/towerBonus.ts
const bonusText = (bonus: { id: string; title: string; description: string }) => t.value.bonuses[bonus.id] ?? bonus;

// Все бонусы по очереди, начиная с сегодняшнего, с датой, когда каждый включится
const rotation = computed(() => {
  const start = TOWER_BONUSES.findIndex((bonus) => bonus.id === currentBonus(now.value).id);
  const next = nextBonusChange(now.value);
  return TOWER_BONUSES.map((_, step) => ({
    ...TOWER_BONUSES[(start + step) % TOWER_BONUSES.length]!,
    from: new Date(next.getFullYear(), next.getMonth(), next.getDate() + (step - 1) * BONUS_PERIOD_DAYS),
  }));
});
const today = computed(() => rotation.value[0]!);
const upcoming = computed(() => rotation.value[1]!);
const changesIn = computed(() => {
  const midnight = new Date(now.value.getFullYear(), now.value.getMonth(), now.value.getDate());
  const days = Math.round((upcoming.value.from.getTime() - midnight.getTime()) / 86_400_000);
  return days <= 1 ? t.value.tomorrow : fill(t.value.inDays, { n: days });
});

const bosses = Object.entries(BOSS_FLOORS).map(([floor, id]) => ({ floor, name: getBossById(id)?.name ?? id }));

const numbers = computed(() => [
  { label: t.value.floors, value: TOWER_FLOORS },
  { label: t.value.bosses, value: bosses.length },
  { label: t.value.attempts, value: TOWER_CONFIG.ATTEMPTS_PER_DAY },
]);

const rules = computed(() => {
  const values = {
    prefix: props.prefix || '!',
    attempts: TOWER_CONFIG.ATTEMPTS_PER_DAY,
    bossEvery: TOWER_CONFIG.BOSS_EVERY,
    winFirst: floorXp(1),
    winLast: floorXp(TOWER_FLOORS),
    lossFirst: lossXp(1),
    lossLast: lossXp(TOWER_FLOORS),
    coinsFirst: floorCoins(1),
    coinsLast: floorCoins(TOWER_FLOORS),
  };
  return t.value.rules.map((rule) => fill(rule, values));
});
</script>

<template>
  <AdminGameCard
    :title="t.title"
    icon="i-lucide-castle"
    :summary="t.summary"
    feature="tower"
    :commands="commands"
    :prefix="prefix"
    :links="links"
    :locale="locale"
  >
    <div class="flex items-start gap-3 rounded-md bg-elevated/50 p-3 sm:p-4">
      <TowerBonusIcon :id="today.id" class="mt-0.5 size-8 shrink-0 text-primary" />
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
          {{ t.today }}
          <AdminFeatureBadges id="tower-bonus" />
        </div>
        <div class="text-base font-semibold text-highlighted">
          {{ bonusText(today).title }}: <span class="font-normal text-default">{{ bonusText(today).description }}</span>
        </div>
        <div class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted">
          <span>{{ fill(t.changesWhen, { when: changesIn, date: formatDay(upcoming.from) }) }}</span>
          <span aria-hidden="true">·</span>
          <span>
            {{ t.nextLabel }}:
            <span class="font-medium text-default">{{ bonusText(upcoming).title }}</span>
            ({{ bonusText(upcoming).description }})
          </span>
        </div>
      </div>
    </div>

    <dl class="grid grid-cols-3 gap-3">
      <AdminStatTile v-for="item in numbers" :key="item.label" :label="item.label" :value="formatNumber(item.value)" />
    </dl>

    <template #details>
      <div>
        <h3 class="font-semibold text-highlighted">{{ t.allBonuses }}</h3>
        <p class="text-sm text-muted">
          {{ fill(t.allBonusesNote, { days: BONUS_PERIOD_DAYS }) }}
        </p>
        <ul class="mt-2 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          <li
            v-for="(bonus, step) in rotation"
            :key="bonus.id"
            class="flex items-center gap-3 rounded-md border p-3"
            :class="step === 0 ? 'border-primary bg-primary/10' : 'border-default'"
          >
            <TowerBonusIcon :id="bonus.id" class="size-7 shrink-0 text-primary" />
            <div class="min-w-0">
              <div class="font-semibold text-highlighted">{{ bonusText(bonus).title }}</div>
              <div class="text-sm text-muted">{{ bonusText(bonus).description }}</div>
              <div class="text-xs" :class="step === 0 ? 'font-semibold text-primary' : 'text-muted'">
                {{ step === 0 ? t.active : fill(t.from, { date: formatDay(bonus.from) }) }}
              </div>
            </div>
          </li>
        </ul>
      </div>

      <div>
        <h3 class="font-semibold text-highlighted">{{ t.rulesTitle }}</h3>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li v-for="rule in rules" :key="rule">{{ rule }}</li>
        </ul>
      </div>

      <div>
        <h3 class="font-semibold text-highlighted">{{ t.bossesTitle }}</h3>
        <div class="mt-2 flex flex-wrap gap-2">
          <UBadge v-for="boss in bosses" :key="boss.floor" color="neutral" variant="subtle" size="lg">
            {{ fill(t.bossFloor, { floor: boss.floor, name: boss.name }) }}
          </UBadge>
        </div>
      </div>
    </template>
  </AdminGameCard>
</template>
