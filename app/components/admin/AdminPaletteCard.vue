<script setup lang="ts">
// Цвета админки: готовые наборы, применяются сразу. Выбор общий для всех устройств.
import { ADMIN_PALETTES } from '~/utils/adminPalettes';

const { current, choose } = useAdminPalette();
</script>

<template>
  <UCard>
    <template #header>
      <h2 class="flex items-center gap-2 text-lg font-semibold text-highlighted">
        Цвета админки
        <AdminFeatureBadges id="admin-palettes" />
      </h2>
    </template>

    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Набор цветов">
        <UButton
          v-for="palette in ADMIN_PALETTES"
          :key="palette.id"
          size="lg"
          color="neutral"
          :variant="current === palette.id ? 'outline' : 'subtle'"
          :class="current === palette.id && 'ring-2 ring-primary'"
          :aria-pressed="current === palette.id"
          @click="choose(palette.id)"
        >
          <span
            class="flex size-6 items-center justify-center rounded-md ring-1 ring-default"
            :style="{ background: palette.surface }"
          >
            <span class="size-3 rounded-full" :style="{ background: palette.swatch }" />
          </span>
          {{ palette.label }}
        </UButton>
      </div>
      <p class="text-sm text-muted">
        Меняются акцент, фон и цвета меток. Выбор сохраняется в базе и действует на всех устройствах, на оверлеи он не влияет.
      </p>
    </div>
  </UCard>
</template>
