// Префикс команд, язык бота и имена текстовых команд для публичных страниц. Один запрос на всё приложение.
import type { PublicInfo } from '#shared/viewerSite';

export const usePublicInfo = () => {
  const info = useState<PublicInfo | null>('public-info', () => null);
  const problem = useState('public-info-problem', () => '');

  const load = async () => {
    if (info.value) return;
    try {
      info.value = await $fetch<PublicInfo>('/api/public/info');
      problem.value = '';
    } catch {
      problem.value = 'Не удалось загрузить данные. Обновите страницу чуть позже.';
    }
  };

  return { info, problem, load };
};
