<script setup lang="ts">
// Личная страница зрителя: свой профиль, переключатель приватности, цвета сайта, последние операции с монетами и выход.
import { avatarLetter, type MeProfile } from '#shared/viewerSite';

definePageMeta({ layout: 'site' });
const { t } = useSiteI18n();
useHead({ title: () => t.value.me.title });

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
    saveError.value = t.value.me.saveError;
  } finally {
    saving.value = false;
  }
};

const route = useRoute();
const error = computed(() => (t.value.me.errors as Record<string, string>)[String(route.query.error ?? '')]);
</script>

<template>
  <div class="flex flex-col gap-6">
    <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.me.title }}</h1>

    <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-triangle-alert" :description="error" />

    <template v-if="loaded">
      <UCard v-if="!user">
        <div class="flex flex-col items-start gap-4">
          <p class="text-sm text-muted">
            {{ t.me.loginText }}
          </p>
          <UButton to="/auth/twitch/viewer/login" external size="xl" icon="i-lucide-log-in">{{ t.home.loginLink }}</UButton>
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
              <UBadge v-if="user.isAdmin" color="primary" variant="subtle" class="w-fit">{{ t.me.streamer }}</UBadge>
            </div>
          </div>
        </UCard>

        <MeSettings v-if="me && !me.profile" v-model:hide="hide" :username="null" :saving="saving" :save-error="saveError" @save="saveHide" />

        <UAlert
          v-if="me && !me.profile"
          color="neutral"
          variant="subtle"
          icon="i-lucide-message-circle"
          :title="t.me.notInBase"
          :description="t.me.notInBaseText"
        />
        <template v-if="me?.profile">
          <ViewerProfile :profile="me.profile" :history="me.history" heading-tag="h2">
            <template #settings>
              <MeSettings v-model:hide="hide" :username="me.profile.viewer.username" :saving="saving" :save-error="saveError" @save="saveHide" />
            </template>
          </ViewerProfile>
        </template>
      </template>
    </template>
  </div>
</template>
