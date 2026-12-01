<script setup lang="ts">
// Настройки зрителя: цвета сайта (в этом браузере) и приватность. Вкладка «Настройки» в «Моём профиле»; пока зрителя
// нет в базе, те же карточки показываются прямо на странице.
import { ADMIN_PALETTES } from '~/utils/adminPalettes';

defineProps<{
  // Ник в базе; null — зрителя там ещё нет
  username: string | null;
  saving: boolean;
  saveError: string;
}>();
const hide = defineModel<boolean>('hide', { required: true });
const emit = defineEmits<{ save: [value: boolean] }>();
const { current, chooseLocal } = useAdminPalette();
</script>

<template>
  <div class="flex flex-col gap-4">
    <UCard>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">Цвета сайта</h2>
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
            @click="chooseLocal(palette.id)"
          >
            <span class="flex size-6 items-center justify-center rounded-md ring-1 ring-default" :style="{ background: palette.surface }">
              <span class="size-3 rounded-full" :style="{ background: palette.swatch }" />
            </span>
            {{ palette.label }}
          </UButton>
        </div>
        <p class="text-sm text-muted">Выбор запоминается в этом браузере.</p>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">Приватность</h2>
      </template>
      <div class="flex flex-col gap-3">
        <USwitch v-model="hide" :disabled="saving || !username" label="Скрыть мой профиль" :description="!username ? 'Станет доступно после вашего первого сообщения в чате на стриме.' : 'Вас не будет в списке зрителей и в топах, а страница /u/ник перестанет открываться.'" @update:model-value="emit('save', $event)" />
        <p v-if="saveError" class="text-sm text-error">{{ saveError }}</p>
        <NuxtLink v-if="username && !hide" :to="`/u/${encodeURIComponent(username)}`" class="text-sm text-primary hover:underline">
          Так вас видят другие
        </NuxtLink>
      </div>
    </UCard>
  </div>
</template>
