<script setup lang="ts">
// Градиенты значков ачивок: металл по ступеням и материалы деталей. Кладётся первым внутри <svg>,
// на него ссылаются заливки `url(#ach-...)` из app/utils/achievementIcons.ts
import { ART_GRADIENTS } from '~/utils/achievementIcons';
</script>

<template>
  <defs>
    <linearGradient
      v-for="gradient in ART_GRADIENTS"
      :id="gradient.id"
      :key="gradient.id"
      :x1="gradient.x1 ?? 0"
      :y1="gradient.y1 ?? 0"
      :x2="gradient.x2 ?? 0"
      :y2="gradient.y2 ?? 1"
    >
      <stop
        v-for="stop in gradient.stops"
        :key="stop[0]"
        :offset="stop[0]"
        :stop-color="stop[1]"
      />
    </linearGradient>
  </defs>
</template>
