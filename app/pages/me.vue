<script setup lang="ts">
// Личная страница зрителя: свой профиль, переключатель приватности, цвета сайта, последние операции с монетами и выход.
import { avatarLetter, VIEWER_LOGIN_ERRORS, type MeProfile } from '#shared/viewerSite';

definePageMeta({ layout: 'site' });
useHead({ title: 'Мой профиль' });

const { user, loaded } = useSiteUser();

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

const route = useRoute();
const error = computed(() => VIEWER_LOGIN_ERRORS[String(route.query.error ?? '')]);
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-6">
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
        <!-- Если профиль уже есть, имя и аватарка показаны в его карточке ниже: не дублируем -->
        <UCard v-if="!me?.profile">
          <div class="flex items-center gap-4">
            <UAvatar :src="user.avatar || undefined" :alt="user.displayName" :text="avatarLetter(user.displayName)" size="3xl" />
            <div class="flex min-w-0 flex-col gap-1">
              <span class="truncate text-xl font-semibold text-highlighted">{{ user.displayName }}</span>
              <span class="truncate text-sm text-muted">@{{ user.login }}</span>
              <UBadge v-if="user.isAdmin" color="primary" variant="subtle" class="w-fit">Стример</UBadge>
            </div>
          </div>
        </UCard>

        <MeSettings v-if="me && !me.profile" v-model:hide="hide" :username="null" :saving="saving" :save-error="saveError" @save="saveHide" />

        <UAlert
          v-if="me && !me.profile"
          color="neutral"
          variant="subtle"
          icon="i-lucide-message-circle"
          title="Вас пока нет в базе"
          description="Напишите что-нибудь в чат на стриме, и здесь появятся уровень, монеты и ачивки."
        />
        <template v-if="me?.profile">
          <ViewerProfile :profile="me.profile" :history="me.history">
            <template #settings>
              <MeSettings v-model:hide="hide" :username="me.profile.viewer.username" :saving="saving" :save-error="saveError" @save="saveHide" />
            </template>
          </ViewerProfile>
        </template>
      </template>
    </template>
  </div>
</template>
