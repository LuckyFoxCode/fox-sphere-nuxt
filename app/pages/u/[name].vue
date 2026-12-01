<script setup lang="ts">
// Публичный профиль зрителя по нику. Скрытый и несуществующий зритель выглядят одинаково: «такого зрителя нет».
import type { PublicViewerProfile } from '#shared/viewerSite';

definePageMeta({ layout: 'site' });

const route = useRoute();
const name = computed(() => String(route.params.name ?? ''));
const { t } = useSiteI18n();
useHead({ title: computed(() => name.value) });

const profile = ref<PublicViewerProfile | null>(null);
const state = ref<'loading' | 'ok' | 'missing' | 'error'>('loading');

const load = async () => {
  state.value = 'loading';
  try {
    profile.value = await $fetch<PublicViewerProfile>(`/api/public/viewers/${encodeURIComponent(name.value)}`);
    state.value = 'ok';
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    state.value = status === 404 ? 'missing' : 'error';
  }
};
onMounted(load);
watch(name, load);
</script>

<template>
  <div class="flex flex-col gap-4">
    <nav class="flex items-center gap-1.5 text-sm text-muted" :aria-label="t.viewerPage.path">
      <NuxtLink to="/viewers" class="hover:text-highlighted">{{ t.viewers.title }}</NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4" />
      <span class="truncate text-highlighted">{{ name }}</span>
    </nav>

    <ViewerProfile v-if="state === 'ok' && profile" :profile="profile" />
    <UCard v-else-if="state === 'missing'">
      <div class="flex flex-col items-start gap-3">
        <p class="text-lg font-semibold text-highlighted">{{ t.viewerPage.missing }}</p>
        <p class="text-sm text-muted">{{ t.viewerPage.missingText }}</p>
        <UButton to="/viewers" color="neutral" variant="subtle" icon="i-lucide-users">{{ t.viewerPage.toList }}</UButton>
      </div>
    </UCard>
    <UAlert v-else-if="state === 'error'" color="error" variant="subtle" icon="i-lucide-unplug" :description="t.viewerPage.loadError" />
  </div>
</template>
