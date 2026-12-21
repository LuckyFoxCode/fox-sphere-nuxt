<script setup lang="ts">
// Слой сезонных тем сцены. Новая тема — ещё один `v-if` с её компонентом; показывается то, что включено
// в админке («Сезонные события») и подходит по режиму и датам.
defineProps<{ hidePlaque?: boolean }>();

const seasons = useSeasons();
const christmas = computed(() => seasons.active('christmas'));
const valentine = computed(() => seasons.active('valentine'));
const affiliate = computed(() => seasons.active('affiliate'));
const birthday = computed(() => seasons.active('birthday'));

onMounted(seasons.start);
onBeforeUnmount(seasons.stop);
</script>

<template>
  <SeasonChristmas v-if="christmas" :intensity="christmas" />
  <SeasonValentine v-if="valentine" :intensity="valentine" :hide-plaque="hidePlaque" />
  <SeasonDate v-if="affiliate" id="affiliate" :intensity="affiliate" :hide-plaque="hidePlaque" />
  <SeasonDate v-if="birthday" id="birthday" :intensity="birthday" :hide-plaque="hidePlaque" />
</template>
