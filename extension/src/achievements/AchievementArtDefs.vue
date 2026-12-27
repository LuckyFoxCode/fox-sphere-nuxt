<script setup lang="ts">
// Общие SVG-градиенты для значков ачивок. Монтируется один раз на вкладке `AchievementsTab`.
import { ART_GRADIENTS } from './icons';
</script>

<template>
  <svg width="0" height="0" style="position: absolute; overflow: hidden" aria-hidden="true" focusable="false">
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
  </svg>
</template>
