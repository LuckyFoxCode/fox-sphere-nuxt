<script setup lang="ts">
// Личная страница зрителя: кто вошёл, цвета сайта и выход. Статистика и приватность придут следующими этапами.
import { avatarLetter, VIEWER_LOGIN_ERRORS } from '#shared/viewerSite';
import { ADMIN_PALETTES } from '~/utils/adminPalettes';

definePageMeta({ layout: 'site' });
useHead({ title: 'Мой профиль' });

const { user, loaded, logout } = useSiteUser();
const { current, chooseLocal } = useAdminPalette();

const route = useRoute();
const error = computed(() => VIEWER_LOGIN_ERRORS[String(route.query.error ?? '')]);
</script>

<template>
  <div class="mx-auto flex max-w-2xl flex-col gap-6">
    <h1 class="text-xl font-semibold text-highlighted">Мой профиль</h1>

    <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-triangle-alert" :description="error" />

    <template v-if="loaded">
      <UCard v-if="!user">
        <div class="flex flex-col items-start gap-4">
          <p class="text-sm text-muted">
            Войдите через Twitch, чтобы увидеть свой профиль и выбрать цвета сайта. Сайт получит только ваш ник и
            аватарку, никаких прав на ваш аккаунт.
          </p>
          <UButton to="/auth/twitch/viewer/login" external size="xl" icon="i-lucide-log-in">Войти через Twitch</UButton>
        </div>
      </UCard>

      <template v-else>
        <UCard>
          <div class="flex items-center gap-4">
            <UAvatar :src="user.avatar || undefined" :alt="user.displayName" :text="avatarLetter(user.displayName)" size="3xl" />
            <div class="flex min-w-0 flex-col gap-1">
              <span class="truncate text-xl font-semibold text-highlighted">{{ user.displayName }}</span>
              <span class="truncate text-sm text-muted">@{{ user.login }}</span>
              <UBadge v-if="user.isAdmin" color="primary" variant="subtle" class="w-fit">Стример</UBadge>
            </div>
            <UButton class="ms-auto" color="neutral" variant="ghost" icon="i-lucide-log-out" @click="logout">Выйти</UButton>
          </div>
        </UCard>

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

        <UAlert
          color="neutral"
          variant="subtle"
          icon="i-lucide-hourglass"
          title="Статистика скоро"
          description="Уровень, монеты, герои и ачивки появятся здесь, а ещё переключатель «скрыть мой профиль»."
        />
      </template>
    </template>
  </div>
</template>
