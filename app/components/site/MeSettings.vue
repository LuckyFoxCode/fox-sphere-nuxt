<script setup lang="ts">
// Настройки зрителя: цвета сайта (в этом браузере) и приватность. Вкладка «Настройки» в «Моём профиле»; пока зрителя
// нет в базе, те же карточки показываются прямо на странице.
import { ADMIN_PALETTES, type AdminPaletteId } from '~/utils/adminPalettes';

defineProps<{
  // Ник в базе; null — зрителя там ещё нет
  username: string | null;
  saving: boolean;
  saveError: string;
}>();
const hide = defineModel<boolean>('hide', { required: true });
const emit = defineEmits<{ save: [value: boolean] }>();
const { current, choose, chooseLocal } = useAdminPalette();
const { user } = useSiteUser();
const { t } = useSiteI18n();
// Для стримера выбор синхронизируется с админкой (через базу), для обычного зрителя — только в этом браузере
const pickPalette = (id: AdminPaletteId) => (user.value?.isAdmin ? choose(id) : chooseLocal(id));
</script>

<template>
  <div class="flex flex-col gap-4">
    <UCard>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">{{ t.settings.colorsTitle }}</h2>
      </template>
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap gap-2" role="group" :aria-label="t.settings.colorsAria">
          <UButton
            v-for="palette in ADMIN_PALETTES"
            :key="palette.id"
            size="lg"
            color="neutral"
            :variant="current === palette.id ? 'outline' : 'subtle'"
            :class="current === palette.id && 'ring-2 ring-primary'"
            :aria-pressed="current === palette.id"
            @click="pickPalette(palette.id)"
          >
            <span class="flex size-6 items-center justify-center rounded-md ring-1 ring-default" :style="{ background: palette.surface }">
              <span class="size-3 rounded-full" :style="{ background: palette.swatch }" />
            </span>
            {{ (t.settings.palettes as Record<string, string>)[palette.id] ?? palette.label }}
          </UButton>
        </div>
        <p class="text-sm text-muted">{{ t.settings.colorsNote }}</p>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">{{ t.settings.privacyTitle }}</h2>
      </template>
      <div class="flex flex-col gap-3">
        <USwitch
          v-model="hide"
          :disabled="saving || !username"
          :label="t.settings.hide"
          :description="!username ? t.settings.hideWait : t.settings.hideDescription"
          @update:model-value="emit('save', $event)"
        />
        <p v-if="saveError" class="text-sm text-error">{{ saveError }}</p>
        <NuxtLink v-if="username && !hide" :to="`/u/${encodeURIComponent(username)}`" class="text-sm text-primary hover:underline">
          {{ t.settings.seenBy }}
        </NuxtLink>
      </div>
    </UCard>
  </div>
</template>
