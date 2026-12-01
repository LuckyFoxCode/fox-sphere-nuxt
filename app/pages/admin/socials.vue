<script setup lang="ts">
// Соцсети: ссылки подвала сайта для зрителей. Правим список и сохраняем целиком, подвал подхватит за минуту.
import { MAX_SOCIALS, SOCIAL_KINDS, type SocialKind, type SocialLink } from '#shared/socials';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useHead({ title: 'Соцсети · админка' });

const { act, leaveIfSignedOut } = useAdminApi();

const links = ref<SocialLink[] | null>(null);
const saved = ref('');
const problem = ref('');
const saving = ref(false);

const kindItems = (Object.keys(SOCIAL_KINDS) as SocialKind[]).map((value) => ({
  value,
  label: SOCIAL_KINDS[value].label,
  icon: SOCIAL_KINDS[value].icon,
}));

const load = async () => {
  try {
    links.value = (await $fetch<{ links: SocialLink[] }>('/api/admin/socials')).links;
    saved.value = JSON.stringify(links.value);
    problem.value = '';
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  }
};
onMounted(load);

const dirty = computed(() => links.value !== null && JSON.stringify(links.value) !== saved.value);
const canAdd = computed(() => (links.value?.length ?? 0) < MAX_SOCIALS);

const add = () => links.value?.push({ kind: 'site', url: '', label: '' });
const remove = (index: number) => links.value?.splice(index, 1);
const move = (index: number, step: -1 | 1) => {
  const list = links.value;
  const target = index + step;
  if (!list || target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target]!, list[index]!];
};

const save = async () => {
  if (!links.value) return;
  saving.value = true;
  if (await act('/api/admin/socials', { links: links.value }, 'Ссылки сохранены')) await load();
  saving.value = false;
};
</script>

<template>
  <AdminPage title="Соцсети" description="Ссылки в подвале сайта для зрителей. Только адреса https://, до 12 штук. Порядок как в списке.">
    <UAlert v-if="problem" color="error" variant="subtle" icon="i-lucide-unplug" title="Не удалось загрузить" :description="problem">
      <template #actions>
        <UButton color="neutral" variant="subtle" @click="load">Повторить</UButton>
      </template>
    </UAlert>

    <div v-else-if="!links" class="flex flex-col gap-3">
      <USkeleton v-for="n in 2" :key="n" class="h-24 w-full" />
    </div>

    <template v-else>
      <UCard>
        <ul v-if="links.length" class="flex flex-col divide-y divide-default">
          <li v-for="(link, index) of links" :key="index" class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center">
            <USelect v-model="link.kind" :items="kindItems" class="w-full lg:w-48" :aria-label="`Сеть, ссылка ${index + 1}`" />
            <UInput v-model="link.url" type="url" placeholder="Адрес ссылки" class="w-full lg:flex-1" :aria-label="`Адрес, ссылка ${index + 1}`" />
            <UInput v-model="link.label" maxlength="40" placeholder="Подпись (необязательно)" class="w-full lg:w-56" :aria-label="`Подпись, ссылка ${index + 1}`" />
            <div class="flex shrink-0 gap-1">
              <UButton color="neutral" variant="ghost" icon="i-lucide-arrow-up" aria-label="Выше" :disabled="index === 0" @click="move(index, -1)" />
              <UButton color="neutral" variant="ghost" icon="i-lucide-arrow-down" aria-label="Ниже" :disabled="index === links.length - 1" @click="move(index, 1)" />
              <UButton color="error" variant="soft" icon="i-lucide-trash-2" aria-label="Убрать ссылку" @click="remove(index)" />
            </div>
          </li>
        </ul>
        <p v-else class="text-sm text-muted">Ссылок нет, в подвале будет только Privacy.</p>

        <template #footer>
          <div class="flex flex-wrap items-center gap-2">
            <UButton color="neutral" variant="subtle" icon="i-lucide-plus" :disabled="!canAdd" @click="add">Добавить ссылку</UButton>
            <UButton class="ms-auto" icon="i-lucide-save" :disabled="!dirty" :loading="saving" @click="save">Сохранить</UButton>
          </div>
        </template>
      </UCard>
    </template>
  </AdminPage>
</template>
