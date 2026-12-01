// Разделы шапки. Новая страница сайта — строка здесь
export const SITE_NAV = [
  { label: 'Главная', to: '/', icon: 'i-lucide-house' },
  { label: 'Команды', to: '/commands', icon: 'i-lucide-terminal' },
  { label: 'Игры', to: '/games', icon: 'i-lucide-gamepad-2' },
  { label: 'Герои', to: '/heroes', icon: 'i-lucide-swords' },
  { label: 'Экономика', to: '/economy', icon: 'i-lucide-coins' },
  { label: 'Зрители', to: '/viewers', icon: 'i-lucide-users' },
] as const;

// Какой раздел шапки подсвечивать на этой странице. Главная только точно, остальные по началу пути;
// профиль зрителя /u/<ник> относится к «Зрители».
export const isNavActive = (itemTo: string, path: string): boolean => {
  const current = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (itemTo === '/') return current === '/';
  if (itemTo === '/viewers' && current.startsWith('/u/')) return true;
  return current === itemTo || current.startsWith(`${itemTo}/`);
};
