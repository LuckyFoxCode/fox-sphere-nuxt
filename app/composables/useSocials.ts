// Ссылки подвала сайта из админки. Пока не загрузились, подвал рисует только Privacy: подменять ссылки на лету не нужно.
import type { SocialLink } from '#shared/socials';

export const useSocials = () => {
  const links = useState<SocialLink[] | null>('site-socials', () => null);

  const load = async () => {
    if (links.value) return;
    try {
      links.value = (await $fetch<{ links: SocialLink[] }>('/api/public/socials')).links;
    } catch {
      links.value = [];
    }
  };

  return { links, load };
};
