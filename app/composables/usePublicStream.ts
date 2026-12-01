// Статус эфира для главной. Обновляется раз в минуту, пока страница открыта.
import type { PublicStream } from '#shared/viewerSite';

export const usePublicStream = () => {
  const stream = ref<PublicStream | null>(null);
  let timer: ReturnType<typeof setInterval> | undefined;

  const load = async () => {
    try {
      stream.value = await $fetch<PublicStream>('/api/public/stream');
    } catch {
      stream.value = { live: null, title: '', game: '', viewers: 0, startedAt: '' };
    }
  };
  onMounted(() => {
    load();
    timer = setInterval(load, 60_000);
  });
  onBeforeUnmount(() => clearInterval(timer));

  return { stream };
};
