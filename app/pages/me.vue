<script setup lang="ts">
// Личная страница зрителя: свой профиль, переключатель приватности, цвета сайта, последние операции с монетами и выход.
import { avatarLetter, VIEWER_LOGIN_ERRORS, type MeProfile } from '#shared/viewerSite';
import { COIN_REASONS } from '#shared/viewers';
import { ADMIN_PALETTES } from '~/utils/adminPalettes';

definePageMeta({ layout: 'site' });
useHead({ title: 'Мой профиль' });

const { user, loaded, logout } = useSiteUser();
const { current, chooseLocal } = useAdminPalette();

const me = ref<MeProfile | null>(null);
const hide = ref(false);
const saving = ref(false);
const saveError = ref('');

const loadMe = async () => {
  try {
    me.value = await $fetch<MeProfile>('/api/me/profile');
    hide.value = me.value.hideProfile;
  } catch {
    me.value = null;
  }
};
watch(user, (value) => value && loadMe(), { immediate: true });

const saveHide = async (value: boolean) => {
  saving.value = true;
  saveError.value = '';
  try {
    await $fetch('/api/me/settings', { method: 'POST', body: { hideProfile: value } });
  } catch {
    hide.value = !value;
    saveError.value = 'Не удалось сохранить. Попробуйте ещё раз.';
  } finally {
    saving.value = false;
  }
};
const reasonName = (reason: string): string => COIN_REASONS[reason] ?? reason;

const route = useRoute();
const error = computed(() => VIEWER_LOGIN_ERRORS[String(route.query.error ?? '')]);
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-6">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-xl font-semibold text-highlighted">Мой профиль</h1>
      <UButton v-if="user && me?.profile" color="neutral" variant="ghost" icon="i-lucide-log-out" @click="logout">Выйти</UButton>
    </div>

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
        <!-- Если профиль уже есть, имя и аватарка показаны в его карточке ниже: не дублируем -->
        <UCard v-if="!me?.profile">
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

        <UCard>
          <template #header>
            <h2 class="text-lg font-semibold text-highlighted">Приватность</h2>
          </template>
          <div class="flex flex-col gap-3">
            <USwitch v-model="hide" :disabled="saving || !me?.profile" label="Скрыть мой профиль" :description="me && !me.profile ? 'Станет доступно после вашего первого сообщения в чате на стриме.' : 'Вас не будет в списке зрителей и в топах, а страница /u/ник перестанет открываться.'" @update:model-value="saveHide" />
            <p v-if="saveError" class="text-sm text-error">{{ saveError }}</p>
            <NuxtLink v-if="me?.profile && !hide" :to="`/u/${encodeURIComponent(me.profile.viewer.username)}`" class="text-sm text-primary hover:underline">
              Так вас видят другие
            </NuxtLink>
          </div>
        </UCard>

        <UAlert
          v-if="me && !me.profile"
          color="neutral"
          variant="subtle"
          icon="i-lucide-message-circle"
          title="Вас пока нет в базе"
          description="Напишите что-нибудь в чат на стриме, и здесь появятся уровень, монеты и ачивки."
        />
        <template v-if="me?.profile">
          <ViewerProfile :profile="me.profile" />
          <UCard>
            <template #header>
              <h2 class="text-lg font-semibold text-highlighted">Мои последние операции</h2>
            </template>
            <ul v-if="me.history.length" class="max-h-96 divide-y divide-default overflow-y-auto">
              <li v-for="item in me.history" :key="item.id" class="flex items-center justify-between gap-3 py-2">
                <span class="min-w-0 truncate">{{ reasonName(item.reason) }}</span>
                <span class="flex shrink-0 items-baseline gap-3">
                  <span class="font-semibold tabular-nums" :class="item.amount >= 0 ? 'text-success' : 'text-error'">{{ item.amount > 0 ? '+' : '' }}{{ formatNumber(item.amount) }}</span>
                  <span class="text-sm text-muted">{{ formatDate(item.createdAt) }}</span>
                </span>
              </li>
            </ul>
            <p v-else class="text-sm text-muted">Операций пока нет.</p>
          </UCard>
        </template>
      </template>
    </template>
  </div>
</template>
