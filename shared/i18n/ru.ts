// Русский. Рыбалка, профиль и новый уровень зрителя — прежние тексты бота; остальное переведено.
import { counter } from './plural';
import type { BotMessages } from './types';

const count = counter('ru');
const coinsText = (coins: number) => count(coins, 'монета', 'монеты', 'монет');

export const ru: BotMessages = {
  levelUp: (name, lvl) => `@${name} достиг(ла) уровня ${lvl}! 🎉`,
  streamLevelUp: (lvl) => `⚡ НОВЫЙ УРОВЕНЬ СТРИМА! Теперь у нас уровень ${lvl}! Продолжайте писать в чат! 🚀`,
  follow: (name) => `🎉 Спасибо за фоллоу, @${name}! Добро пожаловать в семью Foxsphere! 🚀`,
  raid: (name, viewers) =>
    `⚡ @${name} залетает с рейдом: ${count(viewers, 'зритель', 'зрителя', 'зрителей')}! Добро пожаловать в Sphere! 🦊🌐✨`,
  coins: (name, coins) => `@${name}, у тебя ${coinsText(coins)}`,
  site: (name, url) => `🌐 @${name}, сайт канала (профиль, топы, игры): ${url}`,
  profile: (name, { lvl, xp, xpToNext, coins, rank }) =>
    `@${name}: уровень ${lvl}, XP ${xp}/${xpToNext} до следующего, монет ${coins}, место в топе #${rank}`,
  spin: {
    cooldown: (name, seconds, prefix) => `⏳ @${name}, не так быстро! ${prefix}spin снова через ${seconds} с`,
    notEnough: (name, price, have) => `@${name}, не хватает монет: нужно ${price}, у тебя ${have}`,
    coins: (name, coins) => `💰 @${name} вылавливает ${coinsText(coins)}!`,
    xp: (name, xp) => `⚡ @${name} получает ${xp} XP!`,
    jackpotAnnounce: (name) => `👑 @${name} СРЫВАЕТ ДЖЕКПОТ!`,
    jackpotResult: (name, coins, bank) => `🎰 @${name} забирает джекпот: ${coinsText(coins)}! Новый банк: ${bank}`,
    statsNone: (name, prefix) => `@${name}, у тебя ещё нет спинов — жми ${prefix}spin! 🎰`,
    stats: (name, spins, win, loss) => `🎰 @${name}: спинов ${spins}, выиграно ${win}, проиграно ${loss}`,
  },
  fish: {
    cast: (name) => `@${name} забросил удочку…`,
    already: (name) => `@${name}, ты уже рыбачишь`,
    cooldown: (name, seconds) => `⏳ @${name}, удочка не готова — через ${seconds}s`,
    empty: [
      (name) => `🎣 @${name} — клюёт, и тут сорвалась с крючка!`,
      (name) => `🎣 @${name} — клюёт было, да на крючке оказалось пусто…`,
      (name) => `🎣 @${name} — дёрнуло, леска порвалась, улов ушёл`,
    ],
    coins: [
      (name, coins) => `🎣 @${name} — клюёт и вылавливает! +${coins} монет`,
      (name, coins) => `🎣 @${name} — вытащил рыбу на +${coins} монет!`,
      (name, coins) => `🎣 @${name} — на крючке рыба, +${coins} монет 🎉`,
    ],
    xp: (name, xp) => `⚡ @${name} — клюёт! Выловил +${xp} XP`,
    bank: (name, coins) => `🎣 @${name} — клюёт! Вытащил сундук: ${coins} монет ушли в джекпот`,
  },
  tower: {
    queued: (name, position) => `🗼 @${name}, твой герой в очереди на башню: место ${position}`,
    alreadyQueued: (name) => `@${name}, ты уже в очереди на башню`,
    noAttempts: (name, max) => `@${name}, попытки башни на сегодня кончились (${max} в день). Приходи завтра!`,
    complete: (name) => `🏆 @${name}, твой герой прошёл всю башню. Новые этажи уже в пути!`,
    won: (name, hero, floor, enemy, coins, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} опыта героя${levelUp ? `, уровень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `🗼 @${name}: ${hero} победил ${enemy} на этаже ${floor}! +${coins} монет${xpPart ? `, ${xpPart}` : ''}. Попыток осталось: ${left}`;
    },
    lost: (name, hero, floor, enemy, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} опыта героя${levelUp ? `, уровень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `💀 @${name}: ${hero} проиграл ${enemy} на этаже ${floor}.${xpPart ? ` ${xpPart}.` : ''} Попыток осталось: ${left}`;
    },
    conquered: (name, hero, coins, accountXp) =>
      `👑 ПОКОРИТЕЛЬ БАШНИ! @${name} (${hero}) сокрушил 100-й этаж и получил ${coins} монет и +${accountXp} XP! 🏆`,
    partyUsage: (name, prefix) => `@${name}, пиши: ${prefix}tower, ${prefix}tower party @ник или ${prefix}tower party bot`,
    partyNotBossFloor: (name, floor) =>
      `@${name}, пати работает только на босс-этажах (сейчас этаж ${floor})`,
    partyNeedSoloFail: (name, floor, prefix) =>
      `@${name}, сначала попробуй пройти босса на этаже ${floor} в одиночку (${prefix}tower) — после поражения откроется пати`,
    partyNoLimit: (name, max) =>
      `@${name}, лимит пати-боёв на сегодня исчерпан (${max} в день). Приходи завтра!`,
    partyNotFound: (name, target) =>
      `@${name}, зрителя ${target} я не знаю: он должен хоть раз написать в чат`,
    partyCannotInvite: (name, target) => `@${name}, позвать ${target} в пати нельзя`,
    partyBusy: (name) => `@${name}, у тебя уже есть открытое приглашение или вызов`,
    partyHelperBusy: (name, helper) => `@${name}, ${helper} сейчас занят другим вызовом или приглашением`,
    partyBotNotEnough: (name, cost, have) =>
      `@${name}, наёмник стоит ${cost} монет, а у тебя ${have}`,
    partyInvited: (host, hero, floor, boss, helper, seconds, prefix) =>
      `🛡️ @${host} (${hero}) зовёт @${helper} в пати на босса ${boss} (этаж ${floor})! ${prefix}accept помочь, ${prefix}deny отказаться (${seconds} с)`,
    partyExpired: (host, helper) =>
      `⌛ @${host}, @${helper} не ответил за минуту — приглашение сгорело, попытка не потрачена`,
    partyDeclined: (host, helper) =>
      `🏳️ @${helper} отказался от пати с @${host}. Попытка не потрачена`,
    partyAcceptFailed: (helper, host) =>
      `@${helper}, бой пати с @${host} отменён: закончились попытки или этаж уже пройден`,
    partyWon: (host, hero, helper, helperHero, floor, boss, coins, xp, levelUp, left, helperCoins, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} опыта героя${levelUp ? `, уровень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      const helperPart = helperCoins > 0 ? ` · @${helper} получает +${helperCoins} монет за помощь!` : '';
      return `🛡️ @${host} (${hero}) + ${helper} (${helperHero}) победили босса ${boss} на этаже ${floor}! +${coins} монет${xpPart ? `, ${xpPart}` : ''}. Попыток осталось: ${left}${helperPart}`;
    },
    partyLost: (host, hero, helper, helperHero, floor, boss, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} опыта героя${levelUp ? `, уровень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `💀 @${host} (${hero}) + ${helper} (${helperHero}) уступили боссу ${boss} на этаже ${floor}.${xpPart ? ` ${xpPart}.` : ''} Попыток осталось: ${left}`;
    },
  },
  raidBoss: {
    appeared: (kind, by, boss, seconds, prefix, modifier) =>
      `⚔️ ${kind === 'raid' && by ? `Вместе с рейдом от @${by} пришёл босс` : kind === 'points' && by ? `@${by} призывает босса` : 'На стрим пришёл босс'} ${boss}${modifier ? ` [${modifier}]` : ''}! Пиши ${prefix}boss, чтобы вступить в бой: ${seconds} с`,
    cancelled: (boss) => `💨 Босс ${boss} никого не дождался и ушёл. Нужно хотя бы двое`,
    won: (boss, count, pot, lastHit, top, topDamage) =>
      `🏆 Босс ${boss} повержен! Бойцов: ${count}, банк ${pot} монет${lastHit ? `. Последний удар: @${lastHit}` : ''}${top ? `. Больше всех урона: @${top} (${topDamage})` : ''}`,
    lost: (boss, count, coinsEach) => `💀 Босс ${boss} устоял: бойцов было ${count}, не хватило сил. Каждому по ${coinsEach} монет за храбрость`,
    busy: (name) => `@${name}, босс уже на арене`,
  },
  duel: {
    usage: (name, prefix) => `@${name}, пиши: ${prefix}duel @ник или ${prefix}duel bot`,
    notFound: (name, target) => `@${name}, зрителя ${target} я не знаю: он должен хоть раз написать в чат`,
    cannotChallenge: (name, target) => `@${name}, ${target} вызвать нельзя`,
    notEnough: (name, stake, have) => `@${name}, ставка ${stake} монет, а у тебя ${have}`,
    opponentBroke: (name, opponent, stake) => `@${name}, у ${opponent} нет ${stake} монет на ставку`,
    busy: (name) => `@${name}, у тебя уже есть открытый вызов`,
    opponentBusy: (name, opponent) => `@${name}, ${opponent} сейчас занят другой дуэлью`,
    challenge: (name, hero, level, opponent, stake, seconds, prefix) =>
      `⚔️ @${name} (${hero}, ур. ${level}) вызывает @${opponent} на дуэль! Ставка ${stake} монет, победитель забирает всё. ${prefix}accept принять, ${prefix}deny отказаться (${seconds} с)`,
    expired: (name, opponent) => `⌛ @${name}, ${opponent} не ответил, вызов сгорел. Монеты не списаны`,
    nothingToAccept: (name) => `@${name}, тебя никто не вызывал`,
    declined: (challenger, opponent) => `🏳️ @${opponent} отказался от дуэли с @${challenger}. Монеты не списаны`,
    acceptFailed: (name, who, stake) => `@${name}, дуэль отменена: у ${who} нет ${stake} монет. Ничего не списано`,
    fought: (winner, winnerHero, winnerLevel, loser, loserHero, loserLevel, pot) =>
      `⚔️ @${winner} (${winnerHero}, ур. ${winnerLevel}) победил @${loser} (${loserHero}, ур. ${loserLevel}) и забрал ${pot} монет!`,
    botNoFights: (name, max) => `@${name}, бои с ботом на сегодня кончились (${max} в день). Приходи завтра!`,
    botWon: (name, hero, botHero, streak, left, xp, levelUp) =>
      `🤖 @${name}: ${hero} победил бота (${botHero})! Ставка вернулась. Серия: ${streak}. Боёв осталось: ${left}. +${xp} опыта героя${levelUp ? `, уровень ${levelUp}!` : ''}`,
    botLost: (name, hero, botHero, stake, left, xp, levelUp) =>
      `🤖 @${name}: ${hero} проиграл боту (${botHero}). ${stake} монет ушли в банк рулетки. Боёв осталось: ${left}. +${xp} опыта героя${levelUp ? `, уровень ${levelUp}!` : ''}`,
  },
  hero: {
    buyUsage: (name, prefix) => `@${name}, пиши: ${prefix}buy hero <имя героя> или ${prefix}buy fruit`,
    fruitBought: (name, hero, level, price, coinsAfter) =>
      `🍎 @${name}: ${hero} съел фрукт роста и теперь ${level} уровня! -${price} монет, осталось ${coinsAfter}`,
    fruitNotEnough: (name, hero, price, have, shortfall) =>
      `@${name}, фрукт для ${hero} стоит ${price}, у тебя ${have}: не хватает ${shortfall}`,
    fruitMaxLevel: (name, hero) => `@${name}, ${hero} уже достиг максимального уровня`,
    useUsage: (name, prefix) => `@${name}, пиши: ${prefix}use hero <имя героя>`,
    unknown: (name, heroes) => `@${name}, такого героя нет. Есть: ${heroes}`,
    alreadyOwned: (name, hero) => `@${name}, ${hero} у тебя уже есть`,
    notEnough: (name, hero, price, have, shortfall) =>
      `@${name}, ${hero} стоит ${price}, у тебя ${have}: не хватает ${shortfall}`,
    bought: (name, hero, price, coinsAfter, prefix) =>
      price === 0
        ? `🎁 @${name} получил героя ${hero}! Надеть: ${prefix}use hero ${hero.toLowerCase()}`
        : `🛒 @${name} купил героя ${hero} за ${price}, осталось ${coinsAfter}. Надеть: ${prefix}use hero ${hero.toLowerCase()}`,
    notOwned: (name, hero, prefix) => `@${name}, ${hero} ещё не куплен: ${prefix}buy hero ${hero.toLowerCase()}`,
    alreadyActive: (name, hero) => `@${name}, ${hero} уже с тобой`,
    equipped: (name, hero) => `⚔️ @${name} теперь играет за героя ${hero}`,
    roleOnly: (name, hero, access, prefix) =>
      `@${name}, ${hero} не продаётся — он бесплатный для ${access === 'sub' ? 'подписчиков Twitch' : access === 'mod' ? 'модераторов' : 'бота канала'}. Надеть: ${prefix}use hero ${hero.toLowerCase()}`,
    accessDenied: (name, hero, access) =>
      `@${name}, герой ${hero} доступен только для ${access === 'sub' ? 'подписчиков Twitch' : access === 'mod' ? 'модераторов' : 'бота канала'}`,
    skinUsage: (name, prefix, tiers) => `@${name}, пиши: ${prefix}use skin <${tiers}|auto>`,
    skinNoEvolutions: (name, hero) => `@${name}, у героя ${hero} нет скинов эволюции`,
    skinLocked: (name, hero, needLevel, currentLevel) =>
      `@${name}, скин ${needLevel} уровня для ${hero} ещё закрыт (сейчас уровень ${currentLevel})`,
    skinChanged: (name, hero, stage) =>
      stage === null
        ? `✨ @${name}: скин ${hero} переключён на авто (максимальный открытый)`
        : `✨ @${name}: выбран скин #${stage} для ${hero}`,
    ascendNotEligible: (name, hero) =>
      `@${name}, возвышение доступно только 6 базовым героям — ${hero} уже усиливается сам с уровнем`,
    ascendNeedLevel: (name, hero, needLevel, currentLevel) =>
      `@${name}, чтобы возвысить ${hero}, нужен ${needLevel} уровень (сейчас ${currentLevel})`,
    ascendMax: (name, hero) => `@${name}, ${hero} уже возвышен до максимума (★★)`,
    ascendNotEnough: (name, hero, stars, price, have, shortfall) =>
      `@${name}, возвышение ${hero} до ${stars} стоит ${price} монет, у тебя ${have}: не хватает ${shortfall}`,
    ascendDone: (name, hero, stars, passiveTier, price, coinsAfter) =>
      `⭐ @${name}: ${hero} возвышен до ${stars}! Статы усилены, пассивка — ступень ${passiveTier}. -${price} монет, осталось ${coinsAfter}`,
    shop: (name, items, prefix) =>
      `🛒 @${name}, герои: ${items.map((item) => `${item.name} — ${item.price === 0 ? 'бесплатно' : item.price}`).join(', ')}. Купить: ${prefix}buy hero <имя>`,
  },
  pivo: {
    regular: [
      (name) => `🍺 @${name} открывает холодненькое. Будем!`,
      (name) => `🍻 @${name} поднимает тост за Sphere! 🦊`,
      (name) => `🧊 Угощаю я, @${name}! Чат, говорите спасибо!`,
      (name) => `🍺 @${name} угощает весь чат. Салют!`,
      (name) => `⚡ Появилось дикое пиво! @${name} подобрал его. Это супер эффективно!`,
    ],
    golden: (name) => `👑✨ ЗОЛОТОЕ ПИВО! @${name} находит легендарный напиток! 🍺`,
  },
  vip: {
    added: (mod, name) => `🎉 НОВЫЙ VIP! 🎉 @${mod} только что сделал(а) @${name} VIP! Поддержим громко в чате! 💎✨`,
    removed: (mod, name) => `✨ VIP-статус снят: @${mod} изменил(а) права @${name}.`,
    usage: (name, prefix, command) => `@${name}, укажи ник: ${prefix}${command} <ник>`,
    notFound: (name) => `Пользователь @${name} не найден в Twitch.`,
    denied: (name) => `@${name}, у тебя нет прав на эту команду!`,
    failed: (name) => `⚠️ @${name}, Twitch не принял изменение. Попробуй позже.`,
  },
  founder: {
    added: (mod, name) => `🏅 @${mod} делает @${name} основателем (founder)! Бонус XP за сообщения включён. 🎉`,
    removed: (mod, name) => `✨ Статус основателя снят: @${mod} изменил(а) права @${name}.`,
    usage: (name, prefix, command) => `@${name}, укажи ник: ${prefix}${command} <ник>`,
    notFound: (name) => `Пользователь @${name} не найден в Twitch.`,
    denied: (name) => `@${name}, у тебя нет прав на эту команду!`,
    failed: (name) => `⚠️ @${name}, не удалось изменить статус. Попробуй позже.`,
  },
  reward: (name, title) => `🎁 @${name} активирует награду «${title}»! Спасибо, что тратишь баллы! 💜`,
  exchange: (name, title, coins) => `💰 @${name} обменял(а) баллы: «${title}» → +${coins} монет!`,
  leaderboard: (name, top, yourRank) => `🏆 @${name} хвастается лидербордом! Топ-5 по XP: ${top}${yourRank ? ` Ты на ${yourRank} месте.` : ''}`,
  denied: (name) => `@${name}, у тебя нет прав на эту команду!`,
  xpBoost: {
    started: (name, minutes, multiplier) => `⚡ @${name} включает буст XP ×${multiplier} на ${count(minutes, 'минуту', 'минуты', 'минут')}! 🚀`,
    usage: (name, prefix, min, max) => `@${name}, использование: ${prefix}xpboost <${min}-${max}> — длительность в минутах, или ${prefix}xpboost off.`,
    cancelled: (name) => `⚡ @${name} отменяет буст XP! 🛑`,
    noActive: (name) => `@${name}, сейчас нет активного буста XP, который можно отменить.`,
  },
  timer: {
    started: (name, minutes, title) => `@${name}, таймер "${title}" запущен на ${count(minutes, 'минуту', 'минуты', 'минут')}! ⏳`,
    usage: (name, prefix) => `@${name}, время должно быть числом! Пример: ${prefix}timer 60 cyan Мой таймер`,
    stopped: (name) => `@${name}, таймер остановлен. ⏹️`,
  },
  task: {
    current: (name, title, done, total) => `@${name}, сейчас в работе: «${title}» (${done}/${total})`,
    allDone: (name, done, total) => `@${name}, все задачи выполнены! (${done}/${total}) ✅`,
    empty: (name, prefix) => `@${name}, список задач пуст. Модераторы могут добавить через ${prefix}settask <текст>.`,
    added: (name, title, count, max) => `@${name}, задача добавлена (${count}/${max}): «${title}».`,
    full: (name, max, prefix) => `@${name}, список полон (максимум ${max}). Уберите готовые или напишите ${prefix}settask clear.`,
    cleared: (name) => `@${name}, список задач очищен.`,
    completed: (name, title, done, total) => `@${name}, выполнено: «${title}» (${done}/${total})! ✅`,
    alreadyAllDone: (name) => `@${name}, все задачи в списке уже отмечены готовыми!`,
    notFound: (name, index, total) => `@${name}, задачи №${index} нет (доступно 1–${total}).`,
    usage: (name, prefix) => `@${name}, использование: ${prefix}settask <текст> | ${prefix}settask clear`,
  },
  counter: {
    show: (name, label, value) => `@${name}, ${label}: ${value}`,
    empty: (name, prefix) => `@${name}, счётчик сейчас скрыт. Модераторы могут задать его через ${prefix}count <подпись>.`,
    updated: (name, label, value) => `@${name}, ${label}: ${value}`,
    reset: (name, label) => `@${name}, счётчик «${label}» сброшен на 0.`,
    cleared: (name) => `@${name}, счётчик скрыт.`,
    usage: (name, prefix) => `@${name}, использование: ${prefix}count [подпись | число | <число> <подпись> | reset | clear] · ${prefix}count+ [n] · ${prefix}count- [n]`,
  },
  chestAlert: {
    label: 'сундук с сокровищем',
    toBank: (coins) => `+${coinsText(coins)} в банк`,
  },
  lottery: {
    ticketEarned: (name) => `🎉 @${name} набирает нужное количество недельного XP и получает билет VIP-лотереи! Удачи! 🎫✨`,
    ticketHave: (name) => `🎫 @${name}, у тебя уже есть недельный билет VIP-лотереи! Расслабься и жди розыгрыша. 🎉`,
    ticketProgress: (name, xp, threshold) =>
      `💪 @${name}: ${xp}/${threshold} XP для недельной VIP-лотереи. Ещё ${threshold - xp} XP до билета! 🎟️`,
    alreadyRunning: (name) => `@${name}, лотерея уже идёт — держи билеты крепче! 🎰`,
    start: '🎰 Недельная VIP-лотерея стартует! Определяем победителей на оверлее... 🎰',
    final: '✨ Все VIP-статусы розданы, победители на экране! До встречи на следующей неделе! ✨',
    vipFailed: (name) => `⚠️ Не удалось выдать VIP для @${name}. Возможно, у канала закончились VIP-слоты!`,
    postponed: '⚠ На этой неделе никто не получил билет лотереи. Розыгрыш отложен! 💪',
    noTicketsYet: '⚠ На этой неделе ещё никто не получил билет лотереи. Будь первым! 💪',
    totalTickets: (count) => `📊 Владельцев VIP-билетов на этой неделе: ${count}.`,
    ticketList: (names, count, threshold) =>
      `🎟️ Участники VIP-лотереи (${count}): ${names}. ✨ Набери ${threshold} XP до конца недели!`,
  },
  lotteryScene: {
    label: 'недельный розыгрыш',
    title: 'VIP-лотерея',
    intro: 'розыгрыш начинается',
    drawing: 'выбираем победителей…',
    finale: 'новые VIP недели',
    entries: 'участников',
    newVip: 'новый vip',
    extended: 'продлён',
    until: 'vip до следующего розыгрыша',
    listLabel: 'недельные билеты',
    listTitle: (count) => `Билетов: ${count}`,
    more: (count) => `+ ещё ${count}`,
    ticketLabel: 'билет лотереи',
    ticketDetail: 'удачи в недельном розыгрыше',
  },
};
