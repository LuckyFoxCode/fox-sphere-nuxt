// Палитра админки (Nuxt UI). Оверлеи эти цвета не используют: у них свои токены в assets/css/main.css.
// Значение — имя цвета Tailwind (amber, orange, rose, teal, stone, zinc, slate…) или своего оттенка,
// описанного в assets/css/admin.css.
export default defineAppConfig({
  ui: {
    // Плашки-предупреждения: фон не красим в цвет роли (оранжевый рядом с янтарным акцентом сливался с ним),
    // цвет роли остаётся у иконки и рамки, а текст нейтральный. Шапка таблиц — мелкий приглушённый заголовок
    alert: {
      slots: {
        title: 'text-highlighted',
        description: 'text-muted',
      },
    },
    table: {
      slots: {
        th: 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted',
        tr: 'hover:bg-elevated/40',
      },
    },
    colors: {
      primary: 'amber', // акцент: главные кнопки, активный пункт меню
      neutral: 'stone', // фоны, рамки и текст
      // Остальные роли можно переопределить здесь же: secondary, success, info, warning, error
      secondary: 'pink', // метка VIP (как рамка VIP в чате); по умолчанию совпадал бы с info
      warning: 'orange', // иначе предупреждения сливаются с янтарным акцентом
    },
  },
});
