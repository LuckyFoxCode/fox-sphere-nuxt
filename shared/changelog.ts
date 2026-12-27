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
    version: '0.40.0',
    date: '2026-12-27',
    title: {
      ru: 'Расширение Twitch (Fox Sphere): магазин, герои, профиль и все 24 ачивки',
      en: 'Twitch Extension (Fox Sphere): shop, heroes, profile, and all 24 achievements',
      uk: 'Розширення Twitch (Fox Sphere): магазин, герої, профіль та всі 24 ачівки',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Добавлен Video Overlay Fox Sphere прямо поверх плеера Twitch (на русском, английском и украинском): магазин героев с фильтрами, управление своими героями (выбор, фрукт, облики, возвышение ★/★★) и профиль со статистикой.',
          en: 'Added the Fox Sphere Video Overlay right inside the Twitch player (Russian, English, and Ukrainian): hero shop with role filters, hero management (equip, fruit, skins, ★/★★ ascension), and a stats profile.',
          uk: 'Додано Video Overlay Fox Sphere прямо поверх плеєра Twitch (українською, англійською та російською): магазин героїв із фільтрами, керування своїми героями (вибір, фрукт, образи, вознесіння ★/★★) та профіль зі статистикою.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Во вкладке «Ачивки» собраны все 24 достижения в единой витрине 8×3 с живыми значками, прогрессом на каждой плитке и полосой деталей при наведении или клике.',
          en: 'Added an Achievements tab displaying all 24 badges in a single 8×3 showcase with animated emblems, hairline progress bars, and a fixed detail bar on hover or click.',
          uk: 'У вкладці «Ачівки» зібрано всі 24 досягнення в єдиній вітрині 8×3 із живими значками, прогресом на кожній плитці та смугою деталей при наведенні або кліку.',
        },
      },
    ],
  },
  {
    version: '0.39.0',
    date: '2026-12-26',
    title: {
      ru: 'Кооп-пати 2v1 на боссов Башни, наёмник-бот и чип ожидания ответа',
      en: '2v1 Tower boss co-op party, bot mercenary, and pending invite chip',
      uk: 'Кооп-паті 2v1 на босів Вежі, найманець-бот і чип очікування відповіді',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'После поражения на босс-этаже Башни открывается кооп-пати 2v1: позови зрителя (!tower party @ник, ожидание 60 с через !accept / !deny) или найми бота (!tower party bot за 150 монет), до 2 пати-боёв в день.',
          en: 'After a solo defeat on a Tower boss floor, 2v1 co-op party unlocks: invite a viewer (!tower party @nick, 60s window via !accept / !deny) or hire a bot mercenary (!tower party bot for 150 coins), up to 2 party fights per day.',
          uk: 'Після поразки на бос-поверсі Вежі відкривається кооп-паті 2v1: поклич глядача (!tower party @нік, очікування 60 с через !accept / !deny) або найми бота (!tower party bot за 150 монет), до 2 паті-боїв на день.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Бой 2v1 на арене Башни: помощник выходит с 50% статов и своей классовой пассивкой, единственный Танк в пати забирает на себя удары босса, а сам босс раз в 3 хода бьёт AOE-размахом по обоим героям.',
          en: '2v1 fights on the Tower arena: the helper joins at 50% stats with their class passive, a solo Tank in the party draws single-target boss hits, and the boss unleashes an AOE cleave against both heroes every 3rd turn.',
          uk: 'Бій 2v1 на арені Вежі: помічник виходить із 50% статів і своєю класовою пасивкою, єдиний Танк у паті забирає на себе удари боса, а сам бос кожні 3 ходи б’є AOE-розмахом по обох героях.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Добавлена ачивка «Хелпер» (tower-helps, до 50 помощей) и +40 монет живому помощнику за победу (с суточным анти-абузом), а также компактный чип ожидания ответа Fox Glass на оверлее для !duel и !tower party.',
          en: 'Added the Helper achievement (tower-helps, up to 50 assists) with +40 coins per counted win for live helpers (daily anti-abuse caps), plus a compact Fox Glass pending-invite chip on the overlay for !duel and !tower party.',
          uk: 'Додано ачівку «Хелпер» (tower-helps, до 50 допомог) і +40 монет живому помічнику за перемогу (із добовим анти-абузом), а також компактний чип очікування відповіді Fox Glass на оверлеї для !duel і !tower party.',
        },
      },
    ],
  },
  {
    version: '0.38.0',
    date: '2026-12-26',
    title: {
      ru: 'Возвышение базовых героев (★ / ★★) на 50 уровне и баланс финальных боссов',
      en: 'Basic hero Ascension (★ / ★★) at Lv 50 & final boss balance',
      uk: 'Піднесення базових героїв (★ / ★★) на 50 рівні та баланс фінальних босів',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Добавлена команда !ascend для 6 базовых героев на 50 уровне: ★ за 1 500 монет (статы до уровня редких + пассивка II) и ★★ за 2 000 монет (статы до уровня эпических + пассивка III).',
          en: 'Added !ascend for the 6 basic heroes at Lv 50: ★ for 1,500 coins (rare-tier stats + Passive II) and ★★ for 2,000 coins (epic-tier stats + Passive III).',
          uk: 'Додано команду !ascend для 6 базових героїв на 50 рівні: ★ за 1 500 монет (стати до рівня рідкісних + пасивка II) і ★★ за 2 000 монет (стати до рівня епічних + пасивка III).',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Звёзды Возвышения (★ / ★★) теперь отображаются в карточке !profile, на сайте (/heroes, профили зрителей), в тексте вызова перед дуэлью и на полосках HP арены.',
          en: 'Ascension stars (★ / ★★) now show up on !profile cards, on the website (/heroes and viewer profiles), in duel challenge messages, and on arena HP bars.',
          uk: 'Зірки Піднесення (★ / ★★) тепер відображаються в картці !profile, на сайті (/heroes, профілі глядачів), у тексті виклику перед дуеллю та на смужках HP арени.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Усилены боссы 95-го и 100-го этажей Башни, чтобы финал оставался настоящим испытанием даже для сильнейших героев 50-го уровня.',
          en: 'Slightly buffed Floor 95 and Floor 100 Tower bosses so the finale remains a real challenge even for the strongest Lv 50 heroes.',
          uk: 'Трохи посилено босів 95-го та 100-го поверхів Вежі, щоб фінал лишався справжнім випробуванням навіть для найсильніших героїв 50-го рівня.',
        },
      },
    ],
  },
  {
    version: '0.37.0',
    date: '2026-12-26',
    title: {
      ru: 'Башня героев до 100 этажей (2-й акт), скины эволюций на арене и корона Покорителя',
      en: 'Hero Tower expanded to 100 floors (Act 2), evolution skins in arena, and Conqueror crown',
      uk: 'Вежа героїв до 100 поверхів (2-й акт), скіни еволюцій на арені та корона Підкорювача',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Открыт 2-й акт Башни (этажи 46–100): элитные враги-эволюции в скинах Lv 15 и Lv 50 с классовыми пассивками II–III ступени, 2-й круг усиленных боссов, мини-финал Nordic Leader на 95-м и Nightmare Devil Leader на 100-м этаже.',
          en: 'Added Tower Act 2 (floors 46–100): elite evolutionary enemies in Lv 15 and Lv 50 skins with tier II–III passives, a second round of tougher bosses, Elite Nordic Leader on floor 95, and Nightmare Devil Leader on floor 100.',
          uk: 'Відкрито 2-й акт Вежі (поверхи 46–100): елітні вороги-еволюції у скінах Lv 15 та Lv 50 із класовими пасивками II–III ступеня, 2-ге коло посилених босів, міні-фінал Nordic Leader на 95-му та Nightmare Devil Leader на 100-му поверсі.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'За первое покорение 100-го этажа выдаётся куш 2 000 монет, +200 XP аккаунта, праздничный анонс, конфетти на арене и титул 👑 Tower Conqueror в профиле и на сайте. На Lv 50 часть опыта героя в Башне теперь конвертируется в XP аккаунта.',
          en: 'First clear of Floor 100 grants a 2,000-coin jackpot, +200 account XP, a celebratory announcement, arena confetti, and the 👑 Tower Conqueror title on !profile and the website. At Lv 50, excess hero XP in the Tower now converts into account XP.',
          uk: 'За перше підкорення 100-го поверху видається куш 2 000 монет, +200 XP акаунту, святковий анонс, конфеті на арені та титул 👑 Tower Conqueror у профілі й на сайті. На Lv 50 частина досвіду героя у Вежі тепер конвертується в XP акаунту.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Эволюционные скины Lv 15 / Lv 50 теперь отображаются на арене Башни и дуэлей, а пассивки сабских и модерских героев автоматически растут на 15-м и 50-м уровнях. Ачивки «Башня» и «Охотник на боссов» расширены до 100 этажей и 20 боссов.',
          en: 'Evolution skins (Lv 15 / Lv 50) now appear in Tower and Duel arenas, and subscriber/mod hero passives scale automatically at Lv 15 and Lv 50. Tower and Boss Hunter achievements now go up to 100 floors and 20 bosses.',
          uk: 'Скіни еволюцій Lv 15 / Lv 50 тепер відображаються на арені Вежі й дуелей, а пасивки сабських і модерських героїв автоматично ростуть на 15-му та 50-му рівнях. Ачівки «Вежа» та «Мисливець на босів» розширено до 100 поверхів і 20 босів.',
        },
      },
    ],
  },
  {
    version: '0.36.0',
    date: '2026-12-26',
    title: {
      ru: 'Пассивки и бонусы героев, всплывающий XP и звук горна рейд-босса',
      en: 'Hero passives & bonuses, floating chat XP, and raid boss horn',
      uk: 'Пасивки й бонуси героїв, спливаючий XP та звук горна рейд-боса',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'У каждого из 5 классов героев появилась боевая пассивка для Башни, дуэлей и Рейд-босса (шипы и аура отряда у танка, криты у убийцы, ярость у бойца, пробитие брони и вспышка у мага, двойной выстрел у стрелка), с усилением на 15 и 50 уровне у эволюционных героев.',
          en: 'All 5 hero classes now have combat passives across Tower, Duels, and Raid Boss (tank thorns & squad aura, assassin crits, fighter fury, mage armor pierce & arcane flash, ranger double shot), scaling at Lv 15 and Lv 50 for evolutionary heroes.',
          uk: 'У кожного з 5 класів героїв з’явилася бойова пасивка для Вежі, дуелей і Рейд-боса (шипи й аура загону в танка, крити в убивці, лють у бійця, пробиття броні й спалах у мага, подвійний постріл у стрільця) з посиленням на 15 та 50 рівнях у еволюційних героїв.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Добавлены внебоевые бонусы классов (монеты в боях и рулетке, опыт героя, шанс +1 XP за чат и бонусный XP, улов на рыбалке) и описание пассивок на странице героев и в карточке !profile.',
          en: 'Added class non-combat bonuses (battle & roulette coins, hero XP, chat & bonus XP, fishing rewards) along with passive details on the Heroes page and !profile card.',
          uk: 'Додано позабойові бонуси класів (монети в боях і рулетці, досвід героя, шанс +1 XP за чат і бонусний XP, улов на риболовлі) та опис пасивок на сторінці героїв і в картці !profile.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'На оверлее появились всплывающие «+N XP» рядом с героем при получении опыта за чат (с подсветкой бонуса мага) и звук боевого горна при обычном появлении рейд-босса.',
          en: 'Added subtle floating “+N XP” popups beside heroes on chat XP gain (highlighting mage procs) and a war horn audio cue when a raid boss spawns outside Twitch raids.',
          uk: 'На оверлеї з’явилися спливаючі «+N XP» поруч із героєм при отриманні досвіду за чат (із підсвіткою бонусу мага) та звук бойового горна при звичайній появі рейд-боса.',
        },
      },
    ],
  },
  {
    version: '0.35.0',
    date: '2026-12-26',
    title: {
      ru: 'Рейд-босс: баланс малого отряда и модификаторы боя',
      en: 'Raid boss: small squad balance & fight modifiers',
      uk: 'Рейд-бос: баланс малого загону та модифікатори бою',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Для рейд-босса появился авто-бафф «Малый отряд»: когда в бой выходят 2–3 героя, они автоматически получают +15% к урону, чтобы малым составом был честный шанс победить.',
          en: 'Added the automatic “Small Squad” buff for raid boss fights: squads of 2–3 heroes automatically get +15% damage for a fair shot at victory.',
          uk: 'Для рейд-боса з’явився авто-баф «Малий загін»: коли в бій виходять 2–3 герої, вони автоматично отримують +15% до шкоди, щоб малий склад мав чесний шанс перемогти.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Добавлены особые модификаторы рейд-босса (Праздничный, Крит-шторм, Спешка, Щедрый трофей) с отображением на оверлее и в чате, а также карточка правил рейд-босса на странице /games.',
          en: 'Added raid boss fight modifiers (Festive, Crit Storm, Haste, Rich Bounty) shown on the overlay and in chat, plus a Raid boss rules card on /games.',
          uk: 'Додано особливі модифікатори рейд-боса (Святковий, Крит-шторм, Поспіх, Щедра здобич) із показом на оверлеї та в чаті, а також картку правил рейд-боса на сторінці /games.',
        },
      },
    ],
  },
  {
    version: '0.34.0',
    date: '2026-12-25',
    title: {
      ru: 'Живой мир оверлея: 4 времени года и смена суток',
      en: 'Living stream world: 4 seasons and day/night cycle',
      uk: 'Живий світ оверлею: 4 пори року та зміна доби',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'На оверлее появился базовый слой «Живой мир»: зима, весна, лето и осень со своей землёй под героями, сезонным деревом, частицами по краям и круглогодичным костром.',
          en: 'Added a living world base layer to stream overlays with winter, spring, summer, and autumn ground under heroes, seasonal trees, side-edge particles, and a year-round campfire.',
          uk: 'На оверлеї з’явився базовий шар «Живий світ»: зима, весна, літо й осінь зі своєю землею під героями, сезонним деревом, частинками по краях і цілорічним багаттям.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Добавлена плавная смена времени суток (утро, день, закат и ночь) с сезонной длиной дня: костёр разгорается к вечеру, летом ночью появляются светлячки, а на сценах Just Chatting и BRB — мягкий звёздный свет.',
          en: 'Added smooth day/night phases (morning, day, sunset, night) with seasonal daylight schedules: the campfire brightens toward evening, summer nights bring fireflies, and Just Chatting / BRB scenes gain subtle night stars.',
          uk: 'Додано плавну зміну часу доби (ранок, день, захід і ніч) із сезонною тривалістю дня: багаття розгоряється надвечір, влітку вночі з’являються світлячки, а на сценах Just Chatting і BRB — м’яке зоряне світло.',
        },
      },
    ],
  },
  {
    version: '0.33.0',
    date: '2026-12-25',
    title: {
      ru: 'Интерактивные реакции чата на экране',
      en: 'Interactive on-screen chat reactions',
      uk: 'Інтерактивні реакції чату на екрані',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Сообщения с эмоциями (смех, хайп, GG, F, поддержка, музыкальный вайб) и эмоуты канала теперь запускают плавный вылет Twitch-эмоутов на экране стрима.',
          en: 'Emotional chat messages (laugh, hype, GG, F, love, music vibe) and channel emotes now trigger floating Twitch emotes on the stream overlay.',
          uk: 'Повідомлення з емоціями (сміх, хайп, GG, F, підтримка, музичний вайб) та емоути каналу тепер запускають плавний виліт Twitch-емоутів на екрані стріму.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Если эмоцию одновременно поддерживают несколько зрителей, накал растёт — появляется больше эмоутов, латунные искры и мягкий звуковой акцент.',
          en: 'When multiple viewers react together within a short window, the intensity scales up with larger bursts, brass sparks, and a subtle audio accent.',
          uk: 'Якщо емоцію одночасно підтримують кілька глядачів, інтенсивність зростає — з’являється більше емоутів, латунні іскри та м’який звуковий акцент.',
        },
      },
    ],
  },
  {
    version: '0.32.0',
    date: '2026-12-25',
    title: {
      ru: 'Сезонный декор оверлея: снег под героями, облачка и чат',
      en: 'Seasonal overlay decor: snow floor, hero bubbles & chat accents',
      uk: 'Сезонний декор оверлею: сніг під героями, хмарки та чат',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'В рождественской теме на нижней полосе оверлея появился мягкий снег, по которому ходят герои (в полной теме — с тающими следами от шагов и проталиной у костра).',
          en: 'Added a soft snow floor along the bottom hero lane in the Christmas theme, with fading footprints in full mode and a warm melted patch around the campfire.',
          uk: 'У різдвяній темі на нижній смузі оверлею з’явився м’який сніг, по якому ходять герої (у повній темі — зі слідами від кроків, що тануть, та проталиною біля багаття).',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Облачка сообщений над героями и карточки чата на стриме теперь подстраиваются под активный праздник (Рождество, День святого Валентина, годовщина партнёрки и день рождения) в стиле Fox Glass.',
          en: 'Hero speech bubbles and stream chat cards now adapt to the active seasonal theme (Christmas, Valentine’s Day, affiliate anniversary, and birthday) in the Fox Glass style.',
          uk: 'Хмарки повідомлень над героями та картки чату на стрімі тепер підлаштовуються під активне свято (Різдво, День святого Валентина, річниця партнерки та день народження) у стилі Fox Glass.',
        },
      },
    ],
  },
  {
    version: '0.31.0',
    date: '2026-12-25',
    title: {
      ru: 'Новые герои, классы и эволюция скинов',
      en: 'New heroes, classes & evolution skins',
      uk: 'Нові герої, класи та еволюція скінів',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'В магазине появились три новых базовых героя-гоблина (Goblin Male, Goblin Female, Chief Goblin), три особых героя Fallen Angels для подписчиков Twitch и ролевые герои для модераторов и бота.',
          en: 'Added three new goblin heroes to the shop (Goblin Male, Goblin Female, Chief Goblin), three exclusive Fallen Angels for Twitch subscribers, and role heroes for moderators and the channel bot.',
          uk: 'У магазині з’явилися три нові базові герої-гобліни (Goblin Male, Goblin Female, Chief Goblin), три особливі герої Fallen Angels для підписників Twitch і рольові герої для модераторів та бота.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'У каждого героя теперь указан класс (Танк, Убийца, Боец, Маг, Стрелок) и краткое описание роли на сайте, в профиле и в магазине !shop.',
          en: 'Every hero now displays its class (Tank, Assassin, Fighter, Mage, Ranger) and a short role description on the site, in profiles, and in !shop.',
          uk: 'У кожного героя тепер вказано клас (Танк, Убивця, Боєць, Маг, Стрілець) і короткий опис ролі на сайті, у профілі та в магазині !shop.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Добавлена система эволюции скинов (1 / 15 / 50 уровень), команда !use skin <1|2|3|auto> и тизер-блок «Скоро в магазине» на странице /heroes с будущими героями.',
          en: 'Added hero evolution skins (levels 1 / 15 / 50), the !use skin <1|2|3|auto> command, and a “Coming soon” teaser section on /heroes for upcoming heroes.',
          uk: 'Додано систему еволюції скінів (1 / 15 / 50 рівень), команду !use skin <1|2|3|auto> і тизер-блок «Скоро в магазині» на сторінці /heroes із майбутніми героями.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Полоса героев на оверлее переведена на ленивую загрузку и автоматическую очистку памяти, а витрина !shop теперь листается ровно один круг без лишней задержки.',
          en: 'Switched the overlay hero lane to lazy texture loading with automatic memory cleanup, and tuned !shop duration to a single clean pass through open pages.',
          uk: 'Смугу героїв на оверлеї переведено на ліниве завантаження й автоматичне очищення пам’яті, а вітрина !shop тепер гортається рівно одне коло без зайвої затримки.',
        },
      },
    ],
  },
  {
    version: '0.30.0',
    date: '2026-12-24',
    title: {
      ru: 'Карточки-подсказки на оверлее',
      en: 'Overlay tip cards',
      uk: 'Картки-підказки на оверлеї',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'На сцену стрима добавлены вариативные карточки-подсказки Fox Glass: команды (!tower, !duel, !spin, !fish, !profile), портреты героев и боссов, живые цифры канала и ссылка на сайт (!site).',
          en: 'Added rotating Fox Glass tip cards to the stream overlay featuring chat commands (!tower, !duel, !spin, !fish, !profile), hero and boss spotlights, live channel figures, and the site guide (!site).',
          uk: 'На сцену стріму додано варіативні картки-підказки Fox Glass: команди (!tower, !duel, !spin, !fish, !profile), портрети героїв і босів, живі цифри каналу та посилання на сайт (!site).',
        },
      },
    ],
  },
  {
    version: '0.29.0',
    date: '2026-12-23',
    title: {
      ru: 'Интерактивный гид по каналу (/guide)',
      en: 'Interactive channel guide (/guide)',
      uk: 'Інтерактивний гід по каналу (/guide)',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Добавлена страница /guide — слайдер из 6 глав о героях, башне, дуэлях, экономике, баллах и зрителях с реальными спрайтами, живыми цифрами и переключением свайпом, стрелками и по #хэшу.',
          en: 'Added /guide — a 6-chapter interactive slider covering heroes, the tower, duels, economy, points, and viewers with real sprites, live figures, swipe, arrow-key, and #hash navigation.',
          uk: 'Додано сторінку /guide — слайдер із 6 глав про героїв, вежу, дуелі, економіку, бали та глядачів із реальними спрайтами, живими цифрами й перемиканням свайпом, стрілками та за #хешем.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'На главную страницу добавлена компактная карточка-тизер с переходом к гиду.',
          en: 'Added a compact guide teaser card on the home page linking to /guide.',
          uk: 'На головну сторінку додано компактну картку-тизер із переходом до гіду.',
        },
      },
    ],
  },
  {
    version: '0.28.0',
    date: '2026-12-23',
    title: {
      ru: 'Публичный каталог ачивок и рангов',
      en: 'Public achievements & ranks catalog',
      uk: 'Публічний каталог досягнень і рангів',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Добавлена страница /achievements со всеми 23 категориями ачивок, ступенями, порогами и отдельной вкладкой «Ранги уровней».',
          en: 'Added the /achievements page showcasing all 23 achievement categories with every tier and threshold, plus a separate Level ranks tab.',
          uk: 'Додано сторінку /achievements з усіма 23 категоріями досягнень, ступенями, порогами та окремою вкладкою «Ранги рівнів».',
        },
      },
    ],
  },
  {
    version: '0.27.0',
    date: '2026-12-22',
    title: {
      ru: 'Счётчик эфира (Stream Counter)',
      en: 'Stream Counter overlay widget',
      uk: 'Лічильник ефіру (Stream Counter)',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Добавлен компактный чип счётчика Fox Glass (смерти, баги, кружки кофе и т. п.) для сцен scene и chatting, а также команды чата !count, !count+ и !count-.',
          en: 'Added a compact Fox Glass counter chip (deaths, bugs, coffee cups, etc.) for the scene and chatting overlays, plus the !count, !count+, and !count- chat commands.',
          uk: 'Додано компактний чип лічильника Fox Glass (смерті, баги, горнятка кави тощо) для сцен scene і chatting, а також команди чату !count, !count+ і !count-.',
        },
      },
    ],
  },
  {
    version: '0.26.0',
    date: '2026-12-21',
    title: {
      ru: 'Виджет задачи эфира (Focus / Task Chip)',
      en: 'Focus / Task Chip overlay widget',
      uk: 'Віджет задачі ефіру (Focus / Task Chip)',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Добавлен компактный чеклист Fox Glass «Focus» (до 5 задач с галочками и автоматическим прогрессом) для сцен scene, chatting и brb, а также команды чата !task, !settask и !done.',
          en: 'Added a compact Fox Glass Focus checklist (up to 5 tasks with checkboxes and automatic progress) for the scene, chatting, and brb overlays, plus the !task, !settask, and !done chat commands.',
          uk: 'Додано компактний чеклист Fox Glass «Focus» (до 5 задач із галочками та автоматичним прогресом) для сцен scene, chatting і brb, а також команди чату !task, !settask і !done.',
        },
      },
    ],
  },
  {
    version: '0.25.0',
    date: '2026-12-21',
    title: {
      ru: 'Сцены эфира Fox Glass',
      en: 'Fox Glass stream scenes',
      uk: 'Сцени ефіру Fox Glass',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Добавлены отдельные сцены для OBS в стиле Fox Glass: Starting Soon, Be Right Back, Just Chatting (с прозрачным окном 16:9 под камеру), Stream Ending (с итогами и топ-3 зрителей) и Secrets (приватный режим для паролей и .env).',
          en: 'Added full OBS scenes in Fox Glass style: Starting Soon, Be Right Back, Just Chatting (transparent 16:9 webcam cutout), Stream Ending (stream recap and top-3 viewers), and Secrets (privacy screen for passwords and .env files).',
          uk: 'Додано окремі сцени для OBS у стилі Fox Glass: Starting Soon, Be Right Back, Just Chatting (із прозорим вікном 16:9 під камеру), Stream Ending (підсумки та топ-3 глядачів) і Secrets (приватний режим для паролів і .env).',
        },
      },
    ],
  },
  {
    version: '0.24.0',
    date: '2026-12-21',
    title: {
      ru: 'Виджет цели фолловеров на стриме',
      en: 'Follow Goal overlay widget',
      uk: 'Віджет цілі фоловерів на стрімі',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'На сцену стрима добавлен виджет Follow Goal в стиле Fox Glass с двумя режимами отображения (обычный и минимальный) и синхронизацией с целью фолловеров Twitch.',
          en: 'Added a Fox Glass Follow Goal widget to the stream overlay with full and minimal modes synced with Twitch Creator Goals.',
          uk: 'На сцену стріму додано віджет Follow Goal у стилі Fox Glass із двома режимами (повний і мінімальний) та синхронізацією з ціллю фоловерів Twitch.',
        },
      },
    ],
  },
  {
    version: '0.23.0',
    date: '2026-12-20',
    title: {
      ru: 'Новый дизайн оверлея Fox Glass',
      en: 'Fox Glass overlay redesign',
      uk: 'Новий дизайн оверлею Fox Glass',
    },
    items: [
      {
        kind: 'improved',
        text: {
          ru: 'Обновлён внешний вид всего оверлея стрима в едином тёмном стиле Fox Glass: шапка с медальоном уровня, плеер Fox Radio, чат, алерты и плашки героев.',
          en: 'Refreshed the entire stream overlay in the unified dark Fox Glass style: header with level medallion, Fox Radio player, chat, alerts, and hero badges.',
          uk: 'Оновлено вигляд усього оверлею стріму в єдиному темному стилі Fox Glass: шапка з медальйоном рівня, плеєр Fox Radio, чат, алерти та плашки героїв.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Карточка профиля, магазин героев, VIP-лотерея, таблица лидеров, башня героев, рейд-босс и плашки рулетки переведены на единое оформление с улучшенной читаемостью поверх игры.',
          en: 'Updated the profile card, hero shop, VIP lottery, leaderboard, hero tower, raid boss, and roulette overlays to the unified style for better legibility over gameplay.',
          uk: 'Картку профілю, магазин героїв, VIP-лотерею, таблицю лідерів, вежу героїв, рейд-боса та плашки рулетки переведено на єдине оформлення з покращеною читабельністю поверх гри.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Для чисел, таймеров и счётчиков добавлен моноширинный шрифт, а каждое сообщение в чате стало отдельной полупрозрачной строкой с сохранением медалей и ролей.',
          en: 'Added a monospace font for numbers, timers, and counters, and turned each chat message into its own translucent row while keeping rank badges and role chips.',
          uk: 'Для чисел, таймерів і лічильників додано моноширинний шрифт, а кожне повідомлення в чаті стало окремим напівпрозорим рядком зі збереженням медалей і ролей.',
        },
      },
    ],
  },
  {
    version: '0.22.0',
    date: '2026-12-20',
    title: {
      ru: 'Музыкальный виджет: два вида и обновлённый дизайн',
      en: 'Music widget: full & minimal modes and cleaner layout',
      uk: 'Музичний віджет: два вигляди та оновлений дизайн',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'У плеера на стриме появился компактный минимальный режим в одну строку — переключается отдельно от верхней шапки.',
          en: 'Added a compact single-line minimal mode for the stream music player, switched independently from the header.',
          uk: 'У плеєра на стрімі зʼявився компактний мінімальний режим в один рядок — перемикається окремо від верхньої шапки.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Основная карточка плеера выровнена по ширине чата, убрана верхняя плашка с часами, добавлены бегущая строка для длинных названий, понятные статусы паузы, без звука и очереди.',
          en: 'Aligned the full music card with the chat width, removed the top clock tab, added smooth marquee scrolling for long titles, and clearer pause, muted, and queue states.',
          uk: 'Основну картку плеєра вирівняно за шириною чату, прибрано верхню плашку з годинником, додано біжучий рядок для довгих назв, зрозумілі статуси паузи, без звуку та черги.',
        },
      },
    ],
  },
  {
    version: '0.21.1',
    date: '2026-12-20',
    title: {
      ru: 'Главная страница: статус эфира, праздники и мобильная вёрстка',
      en: 'Home page: live status card, holiday banner & mobile layout',
      uk: 'Головна сторінка: статус ефіру, свята та мобільна верстка',
    },
    items: [
      {
        kind: 'fixed',
        text: {
          ru: 'Исправлено вылезание блока героев и названия стрима за край экрана на телефонах, а также тесная шапка на узких экранах.',
          en: 'Fixed the Channel heroes card and stream title overflowing on phones, and tightened the header on narrow screens.',
          uk: 'Виправлено вихід блока героїв та назви стріму за край екрана на телефонах, а також тісну шапку на вузьких екранах.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Статус эфира вынесен в читаемую карточку вровень с праздничной плашкой (на телефоне — выше героев); поправлены контраст и размер календарика до Нового года, снег убран за контент, у цен героев добавлены иконки монет и прямые ссылки.',
          en: 'Stream status is now a legible card paired with the seasonal banner (above heroes on mobile); improved contrast and sizing on the New Year calendar, moved snow behind content, and added coin icons and anchor links for heroes.',
          uk: 'Статус ефіру винесено в читабельну картку врівень зі святковою плашкою (на телефоні — вище героїв); покращено контраст і розмір календарика до Нового року, сніг прибрано за контент, біля цін героїв додано іконки монет і прямі посилання.',
        },
      },
      {
        kind: 'fixed',
        text: {
          ru: 'Новогодняя тема теперь автоматически идёт до 9 января включительно, чтобы не пересекаться с годовщиной партнёрки (с 10 января).',
          en: 'The New Year theme now runs through January 9 so it no longer overlaps with the affiliate anniversary starting January 10.',
          uk: 'Новорічна тема тепер автоматично триває до 9 січня включно, щоб не перетинатися з річницею партнерства (з 10 січня).',
        },
      },
    ],
  },
  {
    version: '0.21.0',
    date: '2026-12-20',
    title: {
      ru: 'Fox Radio: заказы треков за баллы и музыкальный виджет',
      en: 'Fox Radio: Song Request for channel points & music widget',
      uk: 'Fox Radio: замовлення треків за бали та музичний віджет',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Заказ музыки с YouTube и YouTube Music за баллы канала (по ссылке или названию трека) с автоматическим возвратом баллов при отказе.',
          en: 'YouTube and YouTube Music song requests for channel points (by link or track title) with automatic point refunds if rejected.',
          uk: 'Замовлення музики з YouTube та YouTube Music за бали каналу (за посиланням або назвою треку) з автоматичним поверненням балів у разі відхилення.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Виджет «Fox Radio» на стриме с текущим треком, обложкой и прогрессом, а также команда !song в чате.',
          en: 'The Fox Radio widget on stream showing the current track, cover art and progress, plus the !song chat command.',
          uk: 'Віджет «Fox Radio» на стрімі з поточним треком, обкладинкою та прогресом, а також команда !song у чаті.',
        },
      },
    ],
  },
  {
    version: '0.20.2',
    date: '2026-12-19',
    title: {
      ru: 'Иконки и выравнивание шапки на десктопе',
      en: 'Desktop header icons and alignment',
      uk: 'Іконки та вирівнювання шапки на десктопі',
    },
    items: [
      {
        kind: 'improved',
        text: {
          ru: 'В шапку на широких экранах вернулись иконки разделов, а сама навигация выровнена по центру.',
          en: 'Brought back section icons in the desktop header and centered the navigation bar.',
          uk: 'У шапку на широких екранах повернулися іконки розділів, а саму навігацію вирівняно по центру.',
        },
      },
    ],
  },
  {
    version: '0.20.1',
    date: '2026-12-18',
    title: {
      ru: 'Улучшения шапки, мобильной версии и локализации сайта',
      en: 'Header, mobile layout & localization polish',
      uk: 'Покращення шапки, мобільної версії та локалізації сайту',
    },
    items: [
      {
        kind: 'improved',
        text: {
          ru: 'Облегчена шапка сайта на десктопе, выровнены карточки на главной и добавлены быстрые переходы к командам и играм.',
          en: 'Streamlined the desktop header, aligned the home page hero cards, and added quick links to commands and games.',
          uk: 'Полегшено шапку сайту на десктопі, вирівняно картки на головній та додано швидкі переходи до команд і ігор.',
        },
      },
      {
        kind: 'fixed',
        text: {
          ru: 'Исправлены подписи операций дуэлей и рейд-босса в экономике, перевод легенды графика и отображение таблиц, вкладок и плиток на телефонах.',
          en: 'Fixed duel and raid boss labels in the economy report, translated the chart legend, and improved tables, tabs, and stat tiles on mobile.',
          uk: 'Виправлено підписи операцій дуелей і рейд-боса в економіці, переклад легенди графіка та відображення таблиць, вкладок і плиток на телефонах.',
        },
      },
    ],
  },
  {
    version: '0.20.0',
    date: '2026-12-18',
    title: {
      ru: 'Поддержка 2K-оверлея (2560×1440)',
      en: '2K overlay support (2560×1440)',
      uk: 'Підтримка 2K-оверлею (2560×1440)',
    },
    items: [
      {
        kind: 'improved',
        text: {
          ru: 'Оверлей автоматически подстраивается под FullHD (1920×1080) и 2K (2560×1440) с чёткими шрифтами, иконками и героями без размытия.',
          en: 'The stream overlay now adapts automatically to both FullHD (1920×1080) and 2K (2560×1440) with crisp text, icons, and heroes.',
          uk: 'Оверлей автоматично підлаштовується під FullHD (1920×1080) і 2K (2560×1440) із чіткими шрифтами, іконками та героями без розмиття.',
        },
      },
    ],
  },
  {
    version: '0.18.0',
    date: '2026-12-17',
    title: {
      ru: 'Обновлённая шапка стрима и минимальный режим',
      en: 'Refreshed stream header & minimal mode',
      uk: 'Оновлена шапка стріму та мінімальний режим',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Компактный режим шапки оверлея: уровень, XP, банк рулетки, буст, таймер и отсчёт до рейд-босса собраны в одну тонкую плашку сверху.',
          en: 'Added a compact overlay header mode combining stream level, XP, roulette bank, XP boost, timer, and raid boss countdown into a single slim bar.',
          uk: 'Додано компактний режим шапки оверлею: рівень, XP, банк рулетки, буст, таймер і відлік до рейд-боса зібрані в одну тонку плашку зверху.',
        },
      },
      {
        kind: 'improved',
        text: {
          ru: 'Обычный вид шапки стал аккуратнее: все карточки выровнены в одну линию, полоса XP стала компактнее и чётче.',
          en: 'Cleaned up the standard overlay header: all cards now sit on one even row with a sharper, more compact XP bar.',
          uk: 'Звичайний вигляд шапки став охайнішим: усі картки вирівняні в одну лінію, а шкала XP стала компактнішою та чіткішою.',
        },
      },
    ],
  },
  {
    version: '0.17.2',
    date: '2026-12-06',
    title: {
      ru: 'Больше времени на вход в рейд-босса',
      en: 'More time to join the raid boss',
      uk: 'Більше часу на вхід до рейд-боса',
    },
    items: [
      {
        kind: 'improved',
        text: {
          ru: 'Окно вступления в бой с рейд-боссом увеличено с 30 до 60 секунд — теперь рейдеры и зрители успевают написать !boss.',
          en: 'Increased the raid boss join window from 30 to 60 seconds so raiders and viewers have enough time to type !boss.',
          uk: 'Вікно вступу в бій з рейд-босом збільшено з 30 до 60 секунд — тепер рейдери та глядачі встигають написати !boss.',
        },
      },
    ],
  },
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
  {
    version: '0.14.0',
    date: '2026-12-02',
    title: {
      ru: 'Сайт на трёх языках',
      en: 'Site in three languages',
      uk: 'Сайт трьома мовами',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Переключение языка сайта в шапке: русский, английский и украинский.',
          en: 'Language switcher in the header: English, Russian, and Ukrainian.',
          uk: 'Перемикання мови сайту в шапці: українська, англійська та російська.',
        },
      },
    ],
  },
  {
    version: '0.13.0',
    date: '2026-12-01',
    title: {
      ru: 'Новогоднее оформление',
      en: 'New Year theme',
      uk: 'Новорічне оформлення',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Праздничная гирлянда, ёлочка и снег на сайте и на стриме.',
          en: 'Festive garland, Christmas tree, and snow on the site and stream overlay.',
          uk: 'Святкова гірлянда, ялинка та сніг на сайті й на стрімі.',
        },
      },
    ],
  },
  {
    version: '0.10.0',
    date: '2026-12-01',
    title: {
      ru: 'Запуск сайта для зрителей',
      en: 'Viewer website launch',
      uk: 'Запуск сайту для глядачів',
    },
    items: [
      {
        kind: 'added',
        text: {
          ru: 'Открыт сайт канала: команды бота, правила игр, каталог героев, экономика и рейтинг зрителей.',
          en: 'Launched the channel website with bot commands, game rules, hero catalog, economy, and viewer leaderboard.',
          uk: 'Відкрито сайт каналу: команди бота, правила ігор, каталог героїв, економіка та рейтинг глядачів.',
        },
      },
      {
        kind: 'added',
        text: {
          ru: 'Вход через Twitch и личный профиль зрителя с историей монет, ачивками, героями и стриками.',
          en: 'Twitch login and personal viewer profile with coin history, achievements, heroes, and streaks.',
          uk: 'Вхід через Twitch та особистий профіль глядача з історією монет, досягненнями, героями та стріками.',
        },
      },
    ],
  },
];
