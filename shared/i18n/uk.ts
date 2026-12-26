// Украинский. Фразы построены без рода зрителя (настоящее время вместо «закинув/закинула»).
import { counter } from './plural';
import type { BotMessages } from './types';

const count = counter('uk');
const coinsText = (coins: number) => count(coins, 'монета', 'монети', 'монет');

export const uk: BotMessages = {
  levelUp: (name, lvl) => `⚡ @${name} отримує новий рівень: ${lvl}! 🚀 GG!`,
  streamLevelUp: (lvl) => `⚡ НОВИЙ РІВЕНЬ СТРИМУ! Тепер у нас рівень ${lvl}! Пишіть у чат ще! 🚀`,
  follow: (name) => `🎉 Дякуємо за фолов, @${name}! Ласкаво просимо в родину Foxsphere! 🚀`,
  raid: (name, viewers) =>
    `⚡ @${name} залітає з рейдом: ${count(viewers, 'глядач', 'глядачі', 'глядачів')}! Ласкаво просимо у Sphere! 🦊🌐✨`,
  coins: (name, coins) => `💰 Гаманець • @${name} ➔ ${coinsText(coins)} 🪙`,
  site: (name, url) => `🌐 @${name}, сайт каналу (профіль, топи, ігри): ${url}`,
  profile: (name, { lvl, xp, xpToNext, coins, rank }) =>
    `@${name}: рівень ${lvl}, XP ${xp}/${xpToNext} до наступного, монет: ${coins}, місце в топі #${rank}`,
  spin: {
    cooldown: (name, seconds, prefix) => `⏳ @${name}, не так швидко! ${prefix}spin знову через ${seconds} с`,
    notEnough: (name, price, have) => `@${name}, бракує монет: потрібно ${price}, у тебе ${have}`,
    coins: (name, coins) => `💰 @${name} виловлює ${coinsText(coins)}!`,
    xp: (name, xp) => `⚡ @${name} отримує ${xp} XP!`,
    jackpotAnnounce: (name) => `👑 @${name} ЗРИВАЄ ДЖЕКПОТ!`,
    jackpotResult: (name, coins, bank) =>
      `🎰 @${name} забирає джекпот: ${coinsText(coins)}! Новий банк: ${bank}`,
    statsNone: (name, prefix) => `@${name}, у тебе ще немає спінів — тисни ${prefix}spin! 🎰`,
    stats: (name, spins, win, loss) => `🎰 @${name}: спінів ${spins}, виграно ${win}, програно ${loss}`,
  },
  fish: {
    cast: (name) => `@${name} закидає вудку…`,
    already: (name) => `@${name}, ти вже рибалиш`,
    cooldown: (name, seconds) => `⏳ @${name}, вудка ще не готова — через ${seconds} с`,
    empty: [
      (name) => `🎣 @${name} — клює, і тут здобич зривається з гачка!`,
      (name) => `🎣 @${name} — наче клювало, та на гачку порожньо…`,
      (name) => `🎣 @${name} — смикнуло, волосінь порвалася, улов утік`,
    ],
    coins: [
      (name, coins) => `🎣 @${name} — клює, і є улов! +${coinsText(coins)}`,
      (name, coins) => `🎣 @${name} — витягує рибу: +${coinsText(coins)}!`,
      (name, coins) => `🎣 @${name} — риба на гачку, +${coinsText(coins)} 🎉`,
    ],
    xp: (name, xp) => `⚡ @${name} — клює! Улов: +${xp} XP`,
    bank: (name, coins) => `🎣 @${name} — клює! На гачку скриня: ${coinsText(coins)} — у джекпот`,
  },
  tower: {
    queued: (name, position) => `🗼 @${name}, твій герой у черзі на вежу: місце ${position}`,
    alreadyQueued: (name) => `@${name}, ти вже в черзі на вежу`,
    noAttempts: (name, max) => `@${name}, спроби вежі на сьогодні закінчилися (${max} на день). Приходь завтра!`,
    complete: (name) => `🏆 @${name}, твій герой пройшов усю вежу. Нові поверхи вже в дорозі!`,
    won: (name, hero, floor, enemy, coins, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} досвіду героя${levelUp ? `, рівень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `🗼 @${name}: ${hero} переміг ${enemy} на поверсі ${floor}! +${coins} монет${xpPart ? `, ${xpPart}` : ''}. Спроб залишилось: ${left}`;
    },
    lost: (name, hero, floor, enemy, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} досвіду героя${levelUp ? `, рівень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `💀 @${name}: ${hero} програв ${enemy} на поверсі ${floor}.${xpPart ? ` ${xpPart}.` : ''} Спроб залишилось: ${left}`;
    },
    conquered: (name, hero, coins, accountXp) =>
      `👑 ПІДКОРЮВАЧ ВЕЖІ! @${name} (${hero}) здолав 100-й поверх і отримав ${coins} монет та +${accountXp} XP! 🏆`,
    partyUsage: (name, prefix) => `@${name}, пиши: ${prefix}tower, ${prefix}tower party @нік або ${prefix}tower party bot`,
    partyNotBossFloor: (name, floor) =>
      `@${name}, паті працює лише на бос-поверхах (зараз поверх ${floor})`,
    partyNeedSoloFail: (name, floor, prefix) =>
      `@${name}, спершу спробуй пройти боса на поверсі ${floor} самостійно (${prefix}tower) — після поразки відкриється паті`,
    partyNoLimit: (name, max) =>
      `@${name}, ліміт паті-боїв на сьогодні вичерпано (${max} на день). Приходь завтра!`,
    partyNotFound: (name, target) =>
      `@${name}, глядача ${target} я не знаю: він має бодай раз написати в чат`,
    partyCannotInvite: (name, target) => `@${name}, покликати ${target} у паті не можна`,
    partyBusy: (name) => `@${name}, у тебе вже є відкрите запрошення або виклик`,
    partyHelperBusy: (name, helper) => `@${name}, ${helper} зараз зайнятий іншим викликом або запрошенням`,
    partyBotNotEnough: (name, cost, have) =>
      `@${name}, найманець коштує ${cost} монет, а в тебе ${have}`,
    partyInvited: (host, hero, floor, boss, helper, seconds, prefix) =>
      `🛡️ @${host} (${hero}) кличе @${helper} у паті на боса ${boss} (поверх ${floor})! ${prefix}accept допомогти, ${prefix}deny відмовитись (${seconds} с)`,
    partyExpired: (host, helper) =>
      `⌛ @${host}, @${helper} не відповів за хвилину — запрошення згоріло, спроба не витрачена`,
    partyDeclined: (host, helper) =>
      `🏳️ @${helper} відмовився від паті з @${host}. Спроба не витрачена`,
    partyAcceptFailed: (helper, host) =>
      `@${helper}, бій паті з @${host} скасовано: закінчилися спроби або поверх уже пройдено`,
    partyWon: (host, hero, helper, helperHero, floor, boss, coins, xp, levelUp, left, helperCoins, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} досвіду героя${levelUp ? `, рівень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      const helperPart = helperCoins > 0 ? ` · @${helper} отримує +${helperCoins} монет за допомогу!` : '';
      return `🛡️ @${host} (${hero}) + ${helper} (${helperHero}) перемогли боса ${boss} на поверсі ${floor}! +${coins} монет${xpPart ? `, ${xpPart}` : ''}. Спроб залишилось: ${left}${helperPart}`;
    },
    partyLost: (host, hero, helper, helperHero, floor, boss, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} досвіду героя${levelUp ? `, рівень ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `💀 @${host} (${hero}) + ${helper} (${helperHero}) поступилися босу ${boss} на поверсі ${floor}.${xpPart ? ` ${xpPart}.` : ''} Спроб залишилось: ${left}`;
    },
  },
  raidBoss: {
    appeared: (kind, by, boss, seconds, prefix, modifier) =>
      `⚔️ ${kind === 'raid' && by ? `Разом із рейдом від @${by} прийшов бос` : kind === 'points' && by ? `@${by} прикликає боса` : 'На стрім прийшов бос'} ${boss}${modifier ? ` [${modifier}]` : ''}! Пиши ${prefix}boss, щоб вступити в бій: ${seconds} с`,
    cancelled: (boss) => `💨 Бос ${boss} нікого не дочекався і пішов. Потрібно щонайменше двоє`,
    won: (boss, count, pot, lastHit, top, topDamage) =>
      `🏆 Боса ${boss} переможено! Бійців: ${count}, банк ${pot} монет${lastHit ? `. Останній удар: @${lastHit}` : ''}${top ? `. Найбільше шкоди: @${top} (${topDamage})` : ''}`,
    lost: (boss, count, coinsEach) => `💀 Бос ${boss} вистояв: бійців було ${count}, сил не вистачило. Кожному по ${coinsEach} монет за відвагу`,
    busy: (name) => `@${name}, бос уже на арені`,
  },
  duel: {
    usage: (name, prefix) => `@${name}, пиши: ${prefix}duel @нік або ${prefix}duel bot`,
    notFound: (name, target) => `@${name}, глядача ${target} я не знаю: він має бодай раз написати в чат`,
    cannotChallenge: (name, target) => `@${name}, ${target} викликати не можна`,
    notEnough: (name, stake, have) => `@${name}, ставка ${stake} монет, а в тебе ${have}`,
    opponentBroke: (name, opponent, stake) => `@${name}, у ${opponent} немає ${stake} монет на ставку`,
    busy: (name) => `@${name}, у тебе вже є відкритий виклик`,
    opponentBusy: (name, opponent) => `@${name}, ${opponent} зараз зайнятий іншою дуеллю`,
    challenge: (name, hero, level, opponent, stake, seconds, prefix) =>
      `⚔️ @${name} (${hero}, рів. ${level}) викликає @${opponent} на дуель! Ставка ${stake} монет, переможець забирає все. ${prefix}accept прийняти, ${prefix}deny відмовитись (${seconds} с)`,
    expired: (name, opponent) => `⌛ @${name}, ${opponent} не відповів, виклик згорів. Монети не списані`,
    nothingToAccept: (name) => `@${name}, тебе ніхто не викликав`,
    declined: (challenger, opponent) => `🏳️ @${opponent} відмовився від дуелі з @${challenger}. Монети не списані`,
    acceptFailed: (name, who, stake) => `@${name}, дуель скасована: у ${who} немає ${stake} монет. Нічого не списано`,
    fought: (winner, winnerHero, winnerLevel, loser, loserHero, loserLevel, pot) =>
      `⚔️ @${winner} (${winnerHero}, рів. ${winnerLevel}) переміг @${loser} (${loserHero}, рів. ${loserLevel}) і забрав ${pot} монет!`,
    botNoFights: (name, max) => `@${name}, бої з ботом на сьогодні закінчилися (${max} на день). Приходь завтра!`,
    botWon: (name, hero, botHero, streak, left, xp, levelUp) =>
      `🤖 @${name}: ${hero} переміг бота (${botHero})! Ставка повернулась. Серія: ${streak}. Боїв залишилось: ${left}. +${xp} досвіду героя${levelUp ? `, рівень ${levelUp}!` : ''}`,
    botLost: (name, hero, botHero, stake, left, xp, levelUp) =>
      `🤖 @${name}: ${hero} програв боту (${botHero}). ${stake} монет пішли в банк рулетки. Боїв залишилось: ${left}. +${xp} досвіду героя${levelUp ? `, рівень ${levelUp}!` : ''}`,
  },
  hero: {
    buyUsage: (name, prefix) => `@${name}, пиши: ${prefix}buy hero <ім'я героя> або ${prefix}buy fruit`,
    fruitBought: (name, hero, level, price, coinsAfter) =>
      `🍎 @${name}: ${hero} з'їв фрукт росту і тепер ${level} рівня! -${price} монет, залишилось ${coinsAfter}`,
    fruitNotEnough: (name, hero, price, have, shortfall) =>
      `@${name}, фрукт для ${hero} коштує ${price}, у тебе ${have}: не вистачає ${shortfall}`,
    fruitMaxLevel: (name, hero) => `@${name}, ${hero} вже досяг максимального рівня`,
    useUsage: (name, prefix) => `@${name}, пиши: ${prefix}use hero <ім'я героя>`,
    unknown: (name, heroes) => `@${name}, такого героя немає. Є: ${heroes}`,
    alreadyOwned: (name, hero) => `@${name}, ${hero} у тебе вже є`,
    notEnough: (name, hero, price, have, shortfall) =>
      `@${name}, ${hero} коштує ${price}, у тебе ${have}: не вистачає ${shortfall}`,
    bought: (name, hero, price, coinsAfter, prefix) =>
      price === 0
        ? `🎁 @${name} отримав героя ${hero}! Одягнути: ${prefix}use hero ${hero.toLowerCase()}`
        : `🛒 @${name} купив героя ${hero} за ${price}, лишилось ${coinsAfter}. Одягнути: ${prefix}use hero ${hero.toLowerCase()}`,
    notOwned: (name, hero, prefix) => `@${name}, ${hero} ще не куплений: ${prefix}buy hero ${hero.toLowerCase()}`,
    alreadyActive: (name, hero) => `@${name}, ${hero} вже з тобою`,
    equipped: (name, hero) => `⚔️ @${name} тепер грає за героя ${hero}`,
    roleOnly: (name, hero, access, prefix) =>
      `@${name}, ${hero} не продається — він безкоштовний для ${access === 'sub' ? 'підписників Twitch' : access === 'mod' ? 'модераторів' : 'бота каналу'}. Одягнути: ${prefix}use hero ${hero.toLowerCase()}`,
    accessDenied: (name, hero, access) =>
      `@${name}, герой ${hero} доступний лише для ${access === 'sub' ? 'підписників Twitch' : access === 'mod' ? 'модераторів' : 'бота каналу'}`,
    skinUsage: (name, prefix, tiers) => `@${name}, пиши: ${prefix}use skin <${tiers}|auto>`,
    skinNoEvolutions: (name, hero) => `@${name}, у героя ${hero} немає скінів еволюції`,
    skinLocked: (name, hero, needLevel, currentLevel) =>
      `@${name}, скін ${needLevel} рівня для ${hero} ще закритий (зараз рівень ${currentLevel})`,
    skinChanged: (name, hero, stage) =>
      stage === null
        ? `✨ @${name}: скін ${hero} перемкнено на авто (максимальний відкритий)`
        : `✨ @${name}: обрано скін #${stage} для ${hero}`,
    ascendNotEligible: (name, hero) =>
      `@${name}, піднесення доступне лише 6 базовим героям — ${hero} уже посилюється сам із рівнем`,
    ascendNeedLevel: (name, hero, needLevel, currentLevel) =>
      `@${name}, щоб піднести ${hero}, потрібен ${needLevel} рівень (зараз ${currentLevel})`,
    ascendMax: (name, hero) => `@${name}, ${hero} вже піднесений до максимуму (★★)`,
    ascendNotEnough: (name, hero, stars, price, have, shortfall) =>
      `@${name}, піднесення ${hero} до ${stars} коштує ${price} монет, у тебе ${have}: не вистачає ${shortfall}`,
    ascendDone: (name, hero, stars, passiveTier, price, coinsAfter) =>
      `⭐ @${name}: ${hero} піднесений до ${stars}! Стати посилено, пасивка — ступінь ${passiveTier}. -${price} монет, залишилось ${coinsAfter}`,
    shop: (name, items, prefix) =>
      `🛒 @${name}, герої: ${items.map((item) => `${item.name} — ${item.price === 0 ? 'безкоштовно' : item.price}`).join(', ')}. Купити: ${prefix}buy hero <ім'я>`,
  },
  pivo: {
    regular: [
      (name) => `🍺 @${name} відкриває холодненьке. Будьмо!`,
      (name) => `🍻 @${name} піднімає тост за Sphere! 🦊`,
      (name) => `🧊 Частую я, @${name}! Чат, дякуйте!`,
      (name) => `🍺 @${name} пригощає весь чат. Салют!`,
      (name) => `⚡ З'явилося дике пиво! @${name} підібрав його. Це супер ефективно!`,
    ],
    golden: (name) => `👑✨ ЗОЛОТЕ ПИВО! @${name} знаходить легендарний напій! 🍺`,
  },
  vip: {
    added: (mod, name) => `🎉 НОВИЙ VIP! 🎉 @${mod} щойно зробив(ла) @${name} VIP! Підтримайте гучно в чаті! 💎✨`,
    removed: (mod, name) => `✨ VIP-статус знято: @${mod} змінив(ла) права @${name}.`,
    usage: (name, prefix, command) => `@${name}, вкажи нік: ${prefix}${command} <нік>`,
    notFound: (name) => `Користувача @${name} не знайдено в Twitch.`,
    denied: (name) => `@${name}, у тебе немає прав на цю команду!`,
    failed: (name) => `⚠️ @${name}, Twitch не прийняв зміну. Спробуй пізніше.`,
  },
  founder: {
    added: (mod, name) => `🏅 @${mod} робить @${name} засновником (founder)! Бонус XP за повідомлення увімкнено. 🎉`,
    removed: (mod, name) => `✨ Статус засновника знято: @${mod} змінив(ла) права @${name}.`,
    usage: (name, prefix, command) => `@${name}, вкажи нік: ${prefix}${command} <нік>`,
    notFound: (name) => `Користувача @${name} не знайдено в Twitch.`,
    denied: (name) => `@${name}, у тебе немає прав на цю команду!`,
    failed: (name) => `⚠️ @${name}, не вдалося змінити статус. Спробуй пізніше.`,
  },
  reward: (name, title) => `🎁 @${name} активує нагороду «${title}»! Дякую, що витрачаєш бали! 💜`,
  exchange: (name, title, coins) => `💰 @${name} обміняв(ла) бали: «${title}» → +${coins} монет!`,
  leaderboard: (name, top, yourRank) => `🏆 @${name} хизується лідербордом! Топ-5 за XP: ${top}${yourRank ? ` Ти на ${yourRank} місці.` : ''}`,
  denied: (name) => `@${name}, у тебе немає прав на цю команду!`,
  xpBoost: {
    started: (name, minutes, multiplier) => `⚡ @${name} вмикає буст XP ×${multiplier} на ${count(minutes, 'хвилину', 'хвилини', 'хвилин')}! 🚀`,
    usage: (name, prefix, min, max) => `@${name}, використання: ${prefix}xpboost <${min}-${max}> — тривалість у хвилинах, або ${prefix}xpboost off.`,
    cancelled: (name) => `⚡ @${name} скасовує буст XP! 🛑`,
    noActive: (name) => `@${name}, зараз немає активного буста XP, який можна скасувати.`,
  },
  timer: {
    started: (name, minutes, title) => `@${name}, таймер "${title}" запущено на ${count(minutes, 'хвилину', 'хвилини', 'хвилин')}! ⏳`,
    usage: (name, prefix) => `@${name}, час має бути числом! Приклад: ${prefix}timer 60 cyan Мій таймер`,
    stopped: (name) => `@${name}, таймер зупинено. ⏹️`,
  },
  task: {
    current: (name, title, done, total) => `@${name}, зараз у роботі: «${title}» (${done}/${total})`,
    allDone: (name, done, total) => `@${name}, усі задачі виконано! (${done}/${total}) ✅`,
    empty: (name, prefix) => `@${name}, список задач порожній. Модератори можуть додати через ${prefix}settask <текст>.`,
    added: (name, title, count, max) => `@${name}, задачу додано (${count}/${max}): «${title}».`,
    full: (name, max, prefix) => `@${name}, список заповнено (максимум ${max}). Приберіть готові або напишіть ${prefix}settask clear.`,
    cleared: (name) => `@${name}, список задач очищено.`,
    completed: (name, title, done, total) => `@${name}, виконано: «${title}» (${done}/${total})! ✅`,
    alreadyAllDone: (name) => `@${name}, усі задачі у списку вже позначено готовими!`,
    notFound: (name, index, total) => `@${name}, задачі №${index} немає (доступно 1–${total}).`,
    usage: (name, prefix) => `@${name}, використання: ${prefix}settask <текст> | ${prefix}settask clear`,
  },
  counter: {
    show: (name, label, value) => `@${name}, ${label}: ${value}`,
    empty: (name, prefix) => `@${name}, лічильник зараз приховано. Модератори можуть задати його через ${prefix}count <підпис>.`,
    updated: (name, label, value) => `@${name}, ${label}: ${value}`,
    reset: (name, label) => `@${name}, лічильник «${label}» скинуто на 0.`,
    cleared: (name) => `@${name}, лічильник приховано.`,
    usage: (name, prefix) => `@${name}, використання: ${prefix}count [підпис | число | <число> <підпис> | reset | clear] · ${prefix}count+ [n] · ${prefix}count- [n]`,
  },
  chestAlert: {
    label: 'скриня зі скарбом',
    toBank: (coins) => `+${coinsText(coins)} у банк`,
  },
  lottery: {
    ticketEarned: (name) => `🎉 @${name} набирає потрібну кількість тижневого XP і отримує квиток VIP-лотереї! Удачі! 🎫✨`,
    ticketHave: (name) => `🎫 @${name}, у тебе вже є тижневий квиток VIP-лотереї! Розслабся й чекай розіграшу. 🎉`,
    ticketProgress: (name, xp, threshold) =>
      `💪 @${name}: ${xp}/${threshold} XP для тижневої VIP-лотереї. Ще ${threshold - xp} XP до квитка! 🎟️`,
    alreadyRunning: (name) => `@${name}, лотерея вже йде — тримай квитки міцніше! 🎰`,
    start: '🎰 Тижнева VIP-лотерея стартує! Переможців визначаємо на оверлеї... 🎰',
    final: '✨ Усі VIP-статуси роздано, переможці на екрані! До зустрічі наступного тижня! ✨',
    vipFailed: (name) => `⚠️ Не вдалося видати VIP для @${name}. Можливо, у каналу закінчилися VIP-слоти!`,
    postponed: '⚠ Цього тижня ніхто не отримав квиток лотереї. Розіграш відкладено! 💪',
    noTicketsYet: '⚠ Цього тижня ще ніхто не отримав квиток лотереї. Будь першим! 💪',
    totalTickets: (count) => `📊 Власників VIP-квитків цього тижня: ${count}.`,
    ticketList: (names, count, threshold) =>
      `🎟️ Учасники VIP-лотереї (${count}): ${names}. ✨ Набери ${threshold} XP до кінця тижня!`,
  },
  lotteryScene: {
    label: 'тижневий розіграш',
    title: 'VIP-лотерея',
    intro: 'розіграш починається',
    drawing: 'обираємо переможців…',
    finale: 'нові VIP тижня',
    entries: 'учасників',
    newVip: 'новий vip',
    extended: 'продовжено',
    until: 'vip до наступного розіграшу',
    listLabel: 'тижневі квитки',
    listTitle: (count) => `Квитків: ${count}`,
    more: (count) => `+ ще ${count}`,
    ticketLabel: 'квиток лотереї',
    ticketDetail: 'удачі в тижневому розіграші',
  },
};
