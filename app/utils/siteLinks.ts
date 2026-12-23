// Разделы шапки. Новая страница сайта — строка здесь
// `id` — ключ названия в shared/siteText (раздел `nav`)
export const SITE_NAV = [
  { id: 'home', to: '/', icon: 'i-lucide-house' },
  { id: 'commands', to: '/commands', icon: 'i-lucide-terminal' },
  { id: 'games', to: '/games', icon: 'i-lucide-gamepad-2' },
  { id: 'heroes', to: '/heroes', icon: 'i-lucide-swords' },
  { id: 'achievements', to: '/achievements', icon: 'i-lucide-award' },
  { id: 'economy', to: '/economy', icon: 'i-lucide-coins' },
  { id: 'viewers', to: '/viewers', icon: 'i-lucide-users' },
] as const;

// Какой раздел шапки подсвечивать на этой странице. Главная только точно, остальные по началу пути;
// профиль зрителя /u/<ник> относится к «Зрители».
export const isNavActive = (itemTo: string, path: string): boolean => {
  const current = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (itemTo === '/') return current === '/';
  if (itemTo === '/viewers' && current.startsWith('/u/')) return true;
  return current === itemTo || current.startsWith(`${itemTo}/`);
};
