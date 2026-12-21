<script setup lang="ts">
import { getBonusById } from '#shared/towerBonus';

const props = defineProps<{ id: string }>();
const bonus = computed(() => getBonusById(props.id));
</script>

<template>
  <div
    v-if="bonus"
    class="flex items-center gap-2"
  >
    <TowerBonusIcon
      :id="bonus.id"
      class="size-5 shrink-0 text-teal-300"
    />
    <span class="text-[13px] font-bold text-white uppercase">{{ bonus.title }}</span>
    <span class="text-[13px] font-medium text-zinc-300/85">{{ bonus.description }}</span>
  </div>
</template>
