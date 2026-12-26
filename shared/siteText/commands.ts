// Названия и описания команд на английском и украинском. Русский текст лежит в shared/commands.ts
// (его же показывает админка), поэтому здесь только переводы; ключи проверяет TypeScript.
import type { CodeCommandName, CommandCategoryId, CommandRole } from '../commands';
import type { SiteLocale } from '../siteLocale';

type CategoryText = { title: string; description: string };
type CommandText = {
  roles: Record<CommandRole, string>;
  categories: Record<CommandCategoryId, CategoryText>;
  code: Record<CodeCommandName, string>;
  text: Record<string, string>;
};

const en: CommandText = {
  roles: { viewer: 'All viewers', moderator: 'Moderator and streamer', broadcaster: 'Streamer only' },
  categories: {
    about: { title: 'About the channel and project', description: 'Links and personal texts.' },
    chat: { title: 'Help and chat', description: 'Command list, bot version and lurk.' },
    coins: { title: 'Coins and profile', description: 'Balance, viewer card and how to earn coins.' },
    spin: { title: 'Roulette', description: 'A game for coins and viewer stats.' },
    fish: { title: 'Fishing', description: 'A free game: a catch with coins, XP or a chest for the bank.' },
    pivo: { title: 'Beer', description: 'An ordinary phrase or a rare golden beer.' },
    hero: { title: 'Heroes', description: 'Buy a hero for coins, switch the active one, overlay shop.' },
    tower: { title: 'Tower', description: 'A hero fights on a tower floor, rewards and the overlay queue.' },
    duel: { title: 'Duels', description: 'Hero fights for 50 coins: against another viewer or the bot.' },
    boss: { title: 'Raid boss', description: 'A shared boss on the overlay: viewers’ heroes hit it on their own.' },
    lottery: { title: 'VIP lottery', description: 'Tickets for weekly XP and a draw for temporary VIP.' },
    vip: { title: 'VIP', description: 'Give and remove VIP.' },
    founder: { title: 'Founder', description: 'Founder status with an XP bonus.' },
    boost: { title: 'XP boost', description: 'Temporarily multiplies XP for messages.' },
    timer: { title: 'Timer', description: 'A timer on the overlay.' },
    task: { title: 'Focus checklist', description: 'A compact stream task list (up to 5 items) on overlay scenes.' },
    counter: { title: 'Stream counter', description: 'A compact labeled counter on stream scenes.' },
    music: { title: 'Music', description: 'Now playing track and Song Request queue.' },
    other: { title: 'Other text commands', description: 'Commands from the database that are not in the templates.' },
  },
  code: {
    site: 'Link to the channel site: profile, tops, games.',
    coins: 'The viewer’s coin balance.',
    profile: 'The viewer card on the overlay. Writes nothing in chat.',
    spin: 'A roulette spin for coins.',
    spinstats: 'Spins, wins and losses.',
    fish: 'Cast the fishing rod.',
    pivo: 'Open a beer.',
    buy: 'Buy a hero (buy hero <name>) or a growth fruit (buy fruit).',
    use: 'Switch the active hero: use hero <name>.',
    ascend: 'Ascend a basic hero at Lv 50: ★ for 1,500 coins, ★★ for 2,000 coins.',
    tower: 'Send your hero to the next tower floor. Daily attempts are limited.',
    duel: 'Challenge a viewer (duel @name) or fight the bot (duel bot). The stake is 50 coins, 10 bot fights a day.',
    accept: 'Accept a duel challenge.',
    deny: 'Decline a duel challenge.',
    boss: 'Join the raid boss fight while it waits. After that your hero fights on its own.',
    bossstart: 'Call the raid boss manually (test).',
    shop: 'The hero shop on the overlay.',
    ticket: 'Your ticket or the progress towards it.',
    tickets: 'Who already has tickets.',
    runlottery: 'Start the VIP draw.',
    addvip: 'Give VIP: addvip <name>.',
    removevip: 'Remove VIP: removevip <name>.',
    addfounder: 'Give founder status: addfounder <name>.',
    removefounder: 'Remove founder status: removefounder <name>.',
    xpboost: 'Turn on the XP boost: xpboost <minutes>; off turns it off.',
    timer: 'Start a timer: timer <minutes> <color> <title>.',
    stoptimer: 'Stop the timer.',
    task: 'Show the current stream focus task and checklist progress.',
    settask: 'Add a task to the list (settask <text>) or clear the list (settask clear).',
    done: 'Mark the next active task (or task #<n>) as completed.',
    count: 'Show the stream counter; mods can set label, value, reset, or clear.',
    'count+': 'Increment the stream counter by 1 (or by a given amount).',
    'count-': 'Decrement the stream counter by 1 (or by a given amount).',
    song: 'Show the currently playing track and who requested it.',
    skip: 'Skip the current track in the player.',
  },
  text: {
    gh: 'Link to GitHub.',
    tg: 'Link to Telegram.',
    project: 'What is being worked on during the stream.',
    stack: 'Tools and technologies.',
    help: 'List of commands.',
    version: 'Bot version.',
    lurk: 'Go lurk. One of several replies is picked at random.',
    points: 'How to earn and spend coins.',
  },
};

const uk: CommandText = {
  roles: { viewer: 'Усі глядачі', moderator: 'Модератор і стример', broadcaster: 'Лише стример' },
  categories: {
    about: { title: 'Про канал і проєкт', description: 'Посилання й особисті тексти.' },
    chat: { title: 'Довідка й чат', description: 'Список команд, версія бота й лурк.' },
    coins: { title: 'Монети й профіль', description: 'Баланс, картка глядача й як заробити монети.' },
    spin: { title: 'Рулетка', description: 'Гра на монети й статистика глядача.' },
    fish: { title: 'Рибалка', description: 'Безкоштовна гра: улов із монетами, XP або скринею в банк.' },
    pivo: { title: 'Пиво', description: 'Звичайна фраза або рідкісне золоте пиво.' },
    hero: { title: 'Герої', description: 'Купівля героя за монети, зміна активного й вітрина на оверлеї.' },
    tower: { title: 'Вежа', description: 'Бій героя на поверсі вежі, нагороди й черга на оверлеї.' },
    duel: { title: 'Дуелі', description: 'Бій героїв на 50 монет: з іншим глядачем або з ботом.' },
    boss: { title: 'Рейд-бос', description: 'Спільний бос на оверлеї: герої глядачів б’ють його самі.' },
    lottery: { title: 'VIP-лотерея', description: 'Квитки за тижневий XP і розіграш тимчасового VIP.' },
    vip: { title: 'VIP', description: 'Видача й зняття VIP.' },
    founder: { title: 'Founder', description: 'Статус засновника з бонусом XP.' },
    boost: { title: 'Буст XP', description: 'Тимчасове примноження XP за повідомлення.' },
    timer: { title: 'Таймер', description: 'Таймер на оверлеї.' },
    task: { title: 'Задачі ефіру', description: 'Компактний список задач (до 5 рядків) на сценах стріму.' },
    counter: { title: 'Лічильник ефіру', description: 'Компактний лічильник із підписом і числом на сценах стріму.' },
    music: { title: 'Музика', description: 'Поточний трек і черга Song Request.' },
    other: { title: 'Інші текстові команди', description: 'Команди з бази, яких немає в шаблонах.' },
  },
  code: {
    site: 'Посилання на сайт каналу: профіль, топи, ігри.',
    coins: 'Баланс монет глядача.',
    profile: 'Картка глядача на оверлеї. У чат нічого не пише.',
    spin: 'Спін рулетки за монети.',
    spinstats: 'Скільки спінів, виграно й програно.',
    fish: 'Закидання вудки.',
    pivo: 'Відкрити пиво.',
    buy: 'Купити героя (buy hero <ім’я>) або фрукт росту (buy fruit).',
    use: 'Змінити активного героя: use hero <ім’я>.',
    ascend: 'Піднести базового героя на 50 рівні: ★ за 1 500 монет, ★★ за 2 000 монет.',
    tower: 'Відправити героя на наступний поверх вежі. Спроби на день обмежені.',
    duel: 'Викликати глядача на дуель (duel @нік) або битися з ботом (duel bot). Ставка 50 монет, боїв із ботом 10 на день.',
    accept: 'Прийняти виклик на дуель.',
    deny: 'Відмовитися від виклику на дуель.',
    boss: 'Вступити в бій з рейд-босом, поки він чекає. Далі герой б’є сам.',
    bossstart: 'Викликати рейд-боса вручну (перевірка).',
    shop: 'Вітрина героїв на оверлеї.',
    ticket: 'Свій квиток або прогрес до нього.',
    tickets: 'У кого вже є квитки.',
    runlottery: 'Запустити розіграш VIP.',
    addvip: 'Видати VIP: addvip <нік>.',
    removevip: 'Зняти VIP: removevip <нік>.',
    addfounder: 'Видати статус засновника: addfounder <нік>.',
    removefounder: 'Зняти статус засновника: removefounder <нік>.',
    xpboost: 'Увімкнути буст XP: xpboost <хвилини>; off вимикає.',
    timer: 'Запустити таймер: timer <хвилини> <колір> <назва>.',
    stoptimer: 'Зупинити таймер.',
    task: 'Показати поточну задачу та прогрес списку.',
    settask: 'Додати задачу до списку (settask <текст>) або очистити його (settask clear).',
    done: 'Позначити виконаною першу активну задачу або задачу за номером (done <номер>).',
    count: 'Показати лічильник ефіру; мод/стример може задати підпис, число, reset або clear.',
    'count+': 'Збільшити лічильник ефіру на 1 (або на вказане число).',
    'count-': 'Зменшити лічильник ефіру на 1 (або на вказане число).',
    song: 'Показати в чаті поточний трек і хто його замовив.',
    skip: 'Пропустити поточний трек у плеєрі.',
  },
  text: {
    gh: 'Посилання на GitHub.',
    tg: 'Посилання на Telegram.',
    project: 'Над чим іде робота на стрімі.',
    stack: 'Інструменти й технології.',
    help: 'Список команд.',
    version: 'Версія бота.',
    lurk: 'Піти в лурк. З варіантів обирається випадковий.',
    points: 'Як заробити й витратити монети.',
  },
};

const TEXTS: Partial<Record<SiteLocale, CommandText>> = { en, uk };

// Описание и названия для языка сайта; русский берётся из shared/commands.ts как есть
export const commandText = (locale: SiteLocale) => ({
  role: (role: CommandRole, fallback: string): string => TEXTS[locale]?.roles[role] ?? fallback,
  category: (id: CommandCategoryId, fallback: CategoryText): CategoryText => TEXTS[locale]?.categories[id] ?? fallback,
  description: (name: string, isCode: boolean, fallback: string): string => {
    const texts = TEXTS[locale];
    if (!texts) return fallback;
    return (isCode ? texts.code[name as CodeCommandName] : texts.text[name]) ?? fallback;
  },
});
