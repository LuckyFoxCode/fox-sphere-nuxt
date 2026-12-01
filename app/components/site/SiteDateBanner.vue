<script setup lang="ts">
// Плашки личных дат канала на главной (годовщина партнёрки, день рождения). Показываются, пока дата активна
// в админке «События»; своё место и вид у каждой, ссылок нет.
import { affiliateYears } from '#shared/channelDates';

const { active } = useSeasons();
const { t, fill, plural, num } = useSiteI18n();

const items = computed(() => {
  const list: { id: string; icon: string; title: string; text: string }[] = [];
  const years = affiliateYears(new Date());
  if (active('valentine')) {
    list.push({ id: 'valentine', icon: 'i-lucide-heart', title: t.value.dates.valentine.title, text: t.value.dates.valentine.text });
  }
  if (active('affiliate') && years >= 1) {
    list.push({
      id: 'affiliate',
      icon: 'i-lucide-party-popper',
      title: fill(t.value.dates.affiliate.title, { n: num(years), years: plural(years, t.value.dates.affiliate.years) }),
      text: t.value.dates.affiliate.text,
    });
  }
  if (active('birthday')) {
    list.push({ id: 'birthday', icon: 'i-lucide-cake', title: t.value.dates.birthday.title, text: t.value.dates.birthday.text });
  }
  return list;
});
</script>

<template>
  <div v-if="items.length" class="flex w-full max-w-2xl flex-col gap-3">
    <UCard v-for="item in items" :key="item.id" :ui="{ root: 'ring-primary/40' }">
      <div class="flex items-center gap-4">
        <UIcon :name="item.icon" class="size-9 shrink-0 text-primary" />
        <div class="flex min-w-0 flex-col gap-0.5">
          <span class="text-lg font-semibold text-highlighted">{{ item.title }}</span>
          <span class="text-sm text-muted">{{ item.text }}</span>
        </div>
      </div>
    </UCard>
  </div>
</template>
