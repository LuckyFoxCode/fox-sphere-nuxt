// История заметных обновлений сайта и бота для зрителей (страница /changelog).
// Пишем простым языком: только то, что видят зрители на сайте и на стриме (правила — в CLAUDE.md).
import type { SiteLocale } from './siteLocale';

export type ChangelogKind = 'added' | 'improved' | 'fixed';

export type ChangelogItem = {
  kind: ChangelogKind;
  text: Record<SiteLocale, string>;
};

export type ChangelogEntry = {
  version: string;
  /** Дата в формате YYYY-MM-DD */
  date: string;
  title: Record<SiteLocale, string>;
  items: readonly ChangelogItem[];
};

export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    version: '0.17.0',
    date: '2026-12-03',
    title: {
      ru: 'Страница обновлений и профиль на телефоне',
      en: "What's new page & mobile profile",
      uk: 'Сторінка оновлень та профіль на телефоні',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Раздел «Что нового» в подвале сайта — здесь собраны заметные обновления сайта и бота.',
          en: "Added a What's new page in the site footer with notable site and bot updates.",
          uk: 'Розділ «Що нового» у підвалі сайту — тут зібрані помітні оновлення сайту та бота.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Вкладки в профиле зрителя («Монеты», «Ачивки», «Герои», «Стрики», «Настройки») на телефоне теперь прокручиваются сами, не растягивая страницу.',
          en: 'Viewer profile tabs (Coins, Achievements, Heroes, Streaks, Settings) now scroll horizontally on mobile instead of stretching the page.',
          uk: 'Вкладки у профілі глядача («Монети», «Досягнення», «Герої», «Стріки», «Налаштування») на телефоні тепер прокручуються самі, не розтягуючи сторінку.',
        },
      },
    ],
  },
  {
    version: '0.16.2',
    date: '2026-12-02',
    title: {
      ru: 'Праздничные темы на сайте',
      en: 'Seasonal site themes',
      uk: 'Святкові теми на сайті',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Праздничное оформление сайта и стрима для особых дат канала: День святого Валентина, годовщина партнёрки и день рождения стримера.',
          en: 'Seasonal decorations for special channel dates: Valentine’s Day, affiliate anniversary, and streamer birthday.',
          uk: 'Святкове оформлення сайту та стріму для особливих дат каналу: День святого Валентина, річниця партнерки та день народження стрімера.',
        },
      },
      {
        kind: 'fixed',
        text: {
          ru: 'Обновлена иконка лапки на экране загрузки.',
          en: 'Updated the paw icon on the loading screen.',
          uk: 'Оновлено іконку лапки на екрані завантаження.',
        },
      },
    ],
  },
];
