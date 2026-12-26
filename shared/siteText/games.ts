// Тексты игр для сайта: карточки «Игры» и башня. Числа подставляются из shared/ через {имя}, шаблоны по
// одной записи на игру. Русский для карточек берётся из админки (app/utils/adminGames.ts), поэтому здесь
// для него только башня и общие подписи; английский и украинский собраны полностью.
import type { SiteLocale } from '../siteLocale';

export type GameId = 'heroes' | 'duel' | 'raidBoss' | 'roulette' | 'fish' | 'lottery' | 'boost' | 'pivo' | 'economy' | 'achievements';

export type GameText = { title: string; summary: string; rules: string[]; tableTitle?: string; tableHead?: [string, string] };

export type TranslatedGames = {
  commandsLabel: string;
  prizes: { coins: string; xp: string; jackpot: string; empty: string };
  catches: { coins: string; xp: string; bank: string; empty: string };
  squadTier: string;
  thresholds: string;
  games: Record<GameId, GameText>;
};

export type TowerText = {
  title: string;
  summary: string;
  today: string;
  changesWhen: string;
  nextLabel: string;
  tomorrow: string;
  inDays: string;
  floors: string;
  bosses: string;
  attempts: string;
  allBonuses: string;
  allBonusesNote: string;
  active: string;
  from: string;
  rulesTitle: string;
  bossesTitle: string;
  bossFloor: string;
  rules: string[];
  bonuses: Record<string, { title: string; description: string }>;
};

export const UI_TEXT: Record<SiteLocale, { more: string; less: string }> = {
  ru: { more: 'Подробнее', less: 'Свернуть' },
  en: { more: 'Details', less: 'Collapse' },
  uk: { more: 'Докладніше', less: 'Згорнути' },
};

export const TOWER_TEXT: Record<SiteLocale, TowerText> = {
  ru: {
    title: 'Башня героев',
    summary: 'Герои зрителей бьются этаж за этажом: так они растут в уровне и приносят монеты.',
    today: 'Бонус сегодня',
    changesWhen: 'Сменится {when} ({date})',
    nextLabel: 'Дальше',
    tomorrow: 'завтра',
    inDays: 'через {n} дн.',
    floors: 'Этажей',
    bosses: 'Боссов',
    attempts: 'Попыток в день',
    allBonuses: 'Все бонусы по очереди',
    allBonusesNote: 'Один бонус действует {days} дня, одинаково для всех. Меняется сам, нажимать ничего не нужно.',
    active: 'действует сейчас',
    from: 'с {date}',
    rulesTitle: 'Правила',
    bossesTitle: 'Боссы',
    bossFloor: '{floor} этаж: {name}',
    rules: [
      'Зритель пишет {prefix}tower, и активный герой идёт на следующий этаж. Бой проходит сам и показывается на оверлее.',
      'Бои идут по одному, остальные ждут в очереди. Итог бот пишет в чат после боя.',
      'У каждого зрителя {attempts} попыток в день, победа и поражение тратят по одной. Сброс в полночь.',
      'Каждый {bossEvery}-й этаж занимает босс, на остальных стоят герои каталога в другом цвете.',
      'Прогресс по этажам у каждого героя свой. После поражения герой пробует тот же этаж снова.',
      'Скорость решает, кто бьёт чаще. Урон равен атаке минус половина защиты противника, но не меньше 1.',
      'За победу герой получает опыт: от {winFirst} на первом этаже до {winLast} на последнем.',
      'За поражение опыт тоже идёт, но меньше: от {lossFirst} до {lossLast}.',
      'Монеты, от {coinsFirst} до {coinsLast}, зритель получает за каждый этаж только один раз, даже другим героем.',
    ],
    bonuses: {},
  },
  en: {
    title: 'Hero tower',
    summary: 'Viewers’ heroes fight floor by floor: this is how they level up and bring coins.',
    today: 'Bonus today',
    changesWhen: 'Changes {when} ({date})',
    nextLabel: 'Next',
    tomorrow: 'tomorrow',
    inDays: 'in {n} d',
    floors: 'Floors',
    bosses: 'Bosses',
    attempts: 'Attempts a day',
    allBonuses: 'All bonuses in order',
    allBonusesNote: 'One bonus lasts {days} days, the same for everyone. It changes on its own, nothing to press.',
    active: 'active now',
    from: 'from {date}',
    rulesTitle: 'Rules',
    bossesTitle: 'Bosses',
    bossFloor: 'Floor {floor}: {name}',
    rules: [
      'A viewer types {prefix}tower and the active hero goes to the next floor. The fight plays by itself and shows on the overlay.',
      'Fights go one at a time, the rest wait in a queue. The bot writes the result to chat after the fight.',
      'Every viewer has {attempts} attempts a day; a win and a loss each use one. Resets at midnight.',
      'Every {bossEvery}th floor is held by a boss, the other floors by catalog heroes in a different color.',
      'Floor progress is separate for each hero. After a loss the hero tries the same floor again.',
      'Speed decides who hits more often. Damage equals attack minus half of the opponent’s defense, but at least 1.',
      'A win gives the hero experience: from {winFirst} on the first floor to {winLast} on the last.',
      'A loss gives experience too, but less: from {lossFirst} to {lossLast}.',
      'Coins, from {coinsFirst} to {coinsLast}, are paid once per floor per viewer, even with a different hero.',
    ],
    bonuses: {
      fury: { title: 'Fury', description: '+15% hero attack' },
      armor: { title: 'Armor', description: '+15% hero defense' },
      vigor: { title: 'Vigor', description: '+20% hero health' },
      'weak-foes': { title: 'Weak foes', description: '−10% enemy health' },
      'brittle-foes': { title: 'Brittle foes', description: '−15% enemy defense' },
      hunt: { title: 'Hunt', description: '+10% hero speed' },
    },
  },
  uk: {
    title: 'Вежа героїв',
    summary: 'Герої глядачів б’ються поверх за поверхом: так вони ростуть у рівні й приносять монети.',
    today: 'Бонус сьогодні',
    changesWhen: 'Зміниться {when} ({date})',
    nextLabel: 'Далі',
    tomorrow: 'завтра',
    inDays: 'через {n} дн.',
    floors: 'Поверхів',
    bosses: 'Босів',
    attempts: 'Спроб на день',
    allBonuses: 'Усі бонуси по черзі',
    allBonusesNote: 'Один бонус діє {days} дні, однаково для всіх. Змінюється сам, натискати нічого не треба.',
    active: 'діє зараз',
    from: 'з {date}',
    rulesTitle: 'Правила',
    bossesTitle: 'Боси',
    bossFloor: '{floor} поверх: {name}',
    rules: [
      'Глядач пише {prefix}tower, і активний герой іде на наступний поверх. Бій проходить сам і показується на оверлеї.',
      'Бої йдуть по одному, решта чекає в черзі. Підсумок бот пише в чат після бою.',
      'У кожного глядача {attempts} спроб на день, перемога й поразка витрачають по одній. Скидання опівночі.',
      'Кожен {bossEvery}-й поверх займає бос, на решті стоять герої каталогу в іншому кольорі.',
      'Прогрес за поверхами в кожного героя свій. Після поразки герой пробує той самий поверх знову.',
      'Швидкість вирішує, хто б’є частіше. Шкода дорівнює атаці мінус половина захисту супротивника, але не менше 1.',
      'За перемогу герой отримує досвід: від {winFirst} на першому поверсі до {winLast} на останньому.',
      'За поразку досвід теж іде, але менший: від {lossFirst} до {lossLast}.',
      'Монети, від {coinsFirst} до {coinsLast}, глядач отримує за кожен поверх лише один раз, навіть іншим героєм.',
    ],
    bonuses: {
      fury: { title: 'Лють', description: '+15% атаки героїв' },
      armor: { title: 'Броня', description: '+15% захисту героїв' },
      vigor: { title: 'Бадьорість', description: '+20% здоров’я героїв' },
      'weak-foes': { title: 'Слабкі вороги', description: '−10% здоров’я ворогів' },
      'brittle-foes': { title: 'Крихкі вороги', description: '−15% захисту ворогів' },
      hunt: { title: 'Полювання', description: '+10% швидкості героїв' },
    },
  },
};

export const GAME_TEXT: Record<'en' | 'uk', TranslatedGames> = {
  en: {
    commandsLabel: 'Commands',
    prizes: { coins: '{n} coins', xp: '{n} XP', jackpot: 'Jackpot: the whole bank', empty: 'Nothing' },
    catches: { coins: '{n} coins', xp: '{n} XP', bank: 'Chest: {n} coins to the bank', empty: 'The fish got away' },
    squadTier: '{heroes} heroes up to floor {floor}',
    thresholds: '{list} ({unit})',
    games: {
      heroes: {
        title: 'Heroes and leveling',
        summary: 'Viewers buy heroes for coins. A hero walks along the bottom of the screen and grows in the tower.',
        rules: [
          'A new viewer gets a free hero right away.',
          '{prefix}buy hero <name> buys a hero, {prefix}use hero <name> makes it active, {prefix}shop shows the shop on the overlay.',
          '{prefix}buy fruit is a growth fruit: the active hero gets +1 level for {price} coins times its current level (1→2 costs {first}, 2→3 costs {second}). Experience inside the level is kept. This is the main way to spend coins on a hero.',
          'Heroes get experience only from tower fights: more for a win, less for a loss. Chat messages do not raise a hero’s level.',
          'The next level needs {xp} experience times the current level.',
          'Health, attack and defense grow with the level. Speed does not change. Every hero has its own level.',
        ],
      },
      duel: {
        title: 'Duels',
        summary: 'A hero fight for a stake: against another viewer or the bot. Shown on the overlay in the same arena as the tower.',
        rules: [
          '{prefix}duel @name challenges a viewer. The challenge lives {ttl} s and takes nothing; {prefix}accept accepts, {prefix}deny declines.',
          'A stake of {stake} coins is taken from each on acceptance, the winner gets {pot}. The loser loses the stake, no commission.',
          'The challenger’s hero is fixed at the challenge, the opponent’s hero is taken at acceptance: they can switch it with use hero.',
          '{prefix}duel bot is a fight with a copy of your hero. The stake is {stake} coins, a win returns it, a loss goes to the roulette bank. {botFights} fights a day.',
          'The bot is the same hero, but its level depends only on your streak: 1, then +{botLevels} for each win in a row, up to the hero’s maximum. A stronger hero means a longer streak; a loss resets it.',
          'Fights of the same pair of viewers count towards achievements and stats at most {same} times a day. Coins are not affected.',
          'The title on the profile card comes from the rarest duel achievement ({titles} categories with titles).',
        ],
      },
      raidBoss: {
        title: 'Raid boss',
        summary: 'A shared boss on the overlay: viewers form a squad and fight together for a shared coin pot.',
        rules: [
          'When a boss arrives (from a raid, stream timer, {points}-point reward, or manually), viewers have {joinSec} s to type {prefix}boss and join.',
          'At least {minFighters} fighters are needed or the boss leaves (channel points are refunded). The fight lasts {fightSec} s and all heroes fight with their base level-1 stats.',
          'Auto-buff “{smallBuff}”: with 2–{smallMax} fighters, heroes automatically get {smallEffect} so a small squad has a fair chance to win.',
          'The coin pot grows with the squad ({potBase} + {potPer} per fighter, base up to {potCap}). On a win {equalPct}% is split equally and the rest by damage; on a loss {defeatPct}% is split equally.',
          'Every fighter gets account XP ({xpWin} win / {xpLoss} loss, +{lastHitXp} for the last hit) and hero XP ({heroXpWin} / {heroXpLoss}).',
        ],
        tableTitle: 'Fight modifiers',
        tableHead: ['Modifier', 'Effect'],
      },
      roulette: {
        title: 'Roulette',
        summary: 'A spin for coins with prizes and a shared bank. The main way to spend coins.',
        rules: [
          'A spin costs {price} coins, you can repeat it after {cooldown} s.',
          'From each spin {share} coins go to the bank. It is shown in the stream header.',
          'The jackpot takes the whole bank, after that the bank starts at {seed}.',
        ],
        tableTitle: 'Prizes and odds',
        tableHead: ['Prize', 'Chance'],
      },
      fish: {
        title: 'Fishing',
        summary: 'A free game: a viewer casts a rod and gets a catch after a while.',
        rules: [
          'You can cast once every {cooldown} s.',
          'It bites by itself, {min}–{max} s after the cast.',
          'A chest gives the viewer nothing, but tops up the roulette bank and shows on the overlay.',
        ],
        tableTitle: 'Catches and odds',
        tableHead: ['Catch', 'Chance'],
      },
      lottery: {
        title: 'VIP lottery',
        summary: 'Active viewers get a ticket and once a week the streamer draws a temporary VIP.',
        rules: [
          'Messages collect weekly XP: {perMessage} no more often than once per {cooldown} s.',
          'At {threshold} XP a ticket is issued. Permanent VIPs do not take part.',
          'The streamer starts the draw: {prefix}runlottery or the button on the stream console.',
          'Up to {winners} winners, VIP lasts until the next draw.',
          'After the draw, tickets and weekly XP are reset for everyone.',
          '{prefix}tickets shows ticket holders: from {listMin} people as a list on the overlay.',
        ],
      },
      boost: {
        title: 'XP boost',
        summary: 'For a while multiplies message experience by {multiplier}, for viewers and for the stream.',
        rules: [
          '{prefix}xpboost <minutes> turns the boost on for {min}–{max} minutes (without a number {default}), {prefix}xpboost off turns it off.',
          'The streamer and moderators can turn it on.',
          'When the stream gains a level, the boost turns on by itself for {auto} minutes if another is not running.',
          'The boost does not affect experience from roulette, fishing and streaks.',
        ],
      },
      pivo: {
        title: 'Beer',
        summary: 'A joke command: sometimes a golden beer drops, and it piles up in the profile.',
        rules: [
          'You can open a beer once every {cooldown} s.',
          'The golden beer chance is {chance}. It shows as an alert on the overlay.',
          'Beer gives no coins or experience.',
        ],
        tableTitle: 'Golden beer tiers',
        tableHead: ['Tier', 'Golden beers needed'],
      },
      economy: {
        title: 'Coins and experience',
        summary: 'Where viewers’ coins and levels come from.',
        rules: [
          'Message experience no more often than once per {cooldown} s: viewer {viewer}, follower {follower}, subscriber {subscriber}, streamer {broadcaster}.',
          'VIP gets another +{vip}, founder +{founder}.',
          'Messages give no coins. Coins come from roulette, fishing, the tower, streaks and the channel points exchange.',
          'Watch streak: a reward at 3, 5, 7 and from 10 on every fifth. It is streak × {xpPer} XP and streak × {coinsPer} coins, half as much for a repeat.',
        ],
        tableTitle: 'Channel points to coins',
        tableHead: ['Twitch reward', 'Points → coins'],
      },
      achievements: {
        title: 'Achievements',
        summary: 'Badges for games and streaks. They are given automatically and shown on the profile card.',
        rules: [
          'The tier is counted from the viewer’s stats, nothing is given by hand.',
          'The profile card shows the {slots} rarest badges.',
          'All of a viewer’s achievements with progress are on their page in the “Viewers” section.',
        ],
        tableTitle: 'Which achievements exist',
        tableHead: ['Achievement', 'Tier thresholds'],
      },
    },
  },
  uk: {
    commandsLabel: 'Команди',
    prizes: { coins: '{n} монет', xp: '{n} XP', jackpot: 'Джекпот: увесь банк', empty: 'Нічого' },
    catches: { coins: '{n} монет', xp: '{n} XP', bank: 'Скриня: {n} монет у банк', empty: 'Риба зірвалася' },
    squadTier: '{heroes} героїв до поверху {floor}',
    thresholds: '{list} ({unit})',
    games: {
      heroes: {
        title: 'Герої та прокачування',
        summary: 'Глядачі купують героїв за монети. Герой ходить унизу екрана й росте у вежі.',
        rules: [
          'Новий глядач одразу отримує безкоштовного героя.',
          '{prefix}buy hero <ім’я> купує героя, {prefix}use hero <ім’я> робить його активним, {prefix}shop показує вітрину на оверлеї.',
          '{prefix}buy fruit — фрукт росту: активний герой отримує +1 рівень за {price} монет, помножені на його поточний рівень (1→2 коштує {first}, 2→3 коштує {second}). Досвід усередині рівня залишається. Це головний спосіб витрачати монети на героя.',
          'Досвід герою дають лише бої у вежі: перемога більше, поразка менше. Повідомлення в чаті рівень героя не підвищують.',
          'До наступного рівня потрібно {xp} досвіду, помножених на поточний рівень.',
          'З рівнем ростуть здоров’я, атака й захист. Швидкість не змінюється. У кожного героя свій рівень.',
        ],
      },
      duel: {
        title: 'Дуелі',
        summary: 'Бій героїв на ставку: з іншим глядачем або з ботом. Показується на оверлеї тією самою ареною, що й вежа.',
        rules: [
          '{prefix}duel @нік викликає глядача. Виклик живе {ttl} с, нічого не списує; {prefix}accept приймає, {prefix}deny відмовляється.',
          'Ставка {stake} монет з кожного списується при прийнятті, переможець забирає {pot}. Той, хто програв, залишається без ставки, комісії немає.',
          'Герой того, хто викликає, фіксується при виклику, герой суперника береться при прийнятті: він може змінити героя через use hero.',
          '{prefix}duel bot — бій з копією свого героя. Ставка {stake} монет, перемога її повертає, поразка йде в банк рулетки. {botFights} боїв на день.',
          'Бот — той самий герой, але його рівень залежить лише від серії: 1, далі +{botLevels} за кожну перемогу поспіль, не вище максимуму героя. Тому чим прокачаніший герой, тим довша серія; поразка обнуляє її.',
          'Бої тієї самої пари глядачів ідуть у досягнення й статистику не більше {same} разів на добу. Монет це не змінює.',
          'Титул у картці профілю береться з найрідкіснішого дуельного досягнення ({titles} категорії з титулами).',
        ],
      },
      raidBoss: {
        title: 'Рейд-бос',
        summary: 'Спільний бос на оверлеї: глядачі збираються в загін і б’ють його разом за спільний банк монет.',
        rules: [
          'Коли бос виходить (від рейду, таймера ефіру, нагороди за {points} балів або вручну), у глядачів є {joinSec} с, щоб написати {prefix}boss і вступити в бій.',
          'Потрібно щонайменше {minFighters} учасники, інакше бос іде (бали за нагороду повертаються). Бій триває {fightSec} с, усі герої б’ються базовими статами 1-го рівня.',
          'Авто-баф «{smallBuff}»: якщо вийшло 2–{smallMax} бійці, герої автоматично отримують {smallEffect}, щоб малий загін мав чесний шанс перемогти.',
          'Банк монет росте з числом учасників ({potBase} + {potPer} за бійця, база до {potCap}). За перемогу {equalPct}% ділиться порівну, решта за шкодою; за поразку — {defeatPct}% порівну.',
          'Усі учасники отримують досвід акаунта ({xpWin} за перемогу / {xpLoss} за поразку, +{lastHitXp} за останній удар) і досвід героя ({heroXpWin} / {heroXpLoss}).',
        ],
        tableTitle: 'Модифікатори бою',
        tableHead: ['Модифікатор', 'Ефект'],
      },
      roulette: {
        title: 'Рулетка',
        summary: 'Спін за монети з призами та спільним банком. Головний спосіб витрачати монети.',
        rules: [
          'Спін коштує {price} монет, повторити можна через {cooldown} с.',
          'З кожного спіна {share} монет іде в банк. Він видний у шапці стріму.',
          'Джекпот забирає весь банк, після цього банк починається з {seed}.',
        ],
        tableTitle: 'Призи та шанси',
        tableHead: ['Приз', 'Шанс'],
      },
      fish: {
        title: 'Рибалка',
        summary: 'Безкоштовна гра: глядач закидає вудку й за деякий час отримує улов.',
        rules: [
          'Закинути можна раз на {cooldown} с.',
          'Клює саме, через {min}–{max} с після закидання.',
          'Скриня нічого не дає глядачу, але поповнює банк рулетки й показується на оверлеї.',
        ],
        tableTitle: 'Улов і шанси',
        tableHead: ['Улов', 'Шанс'],
      },
      lottery: {
        title: 'VIP-лотерея',
        summary: 'Активні глядачі отримують квиток, а стример раз на тиждень розігрує тимчасовий VIP.',
        rules: [
          'За повідомлення збирається тижневий XP: {perMessage} не частіше ніж раз на {cooldown} с.',
          'На {threshold} XP видається квиток. Постійні VIP у розіграші не беруть участі.',
          'Розіграш запускає стример: {prefix}runlottery або кнопка на пульті ефіру.',
          'Переможців до {winners}, VIP тримається до наступного розіграшу.',
          'Після розіграшу квитки й тижневий XP обнуляються в усіх.',
          '{prefix}tickets показує власників квитків: від {listMin} людей списком на оверлеї.',
        ],
      },
      boost: {
        title: 'Буст XP',
        summary: 'На деякий час примножує на {multiplier} досвід за повідомлення, і глядачам, і стриму.',
        rules: [
          '{prefix}xpboost <хвилини> вмикає буст на {min}–{max} хвилин (без числа {default}), {prefix}xpboost off вимикає.',
          'Вмикати можуть стример і модератори.',
          'Коли стрім отримує новий рівень, буст сам вмикається на {auto} хвилин, якщо інший не йде.',
          'На досвід із рулетки, рибалки та стріків буст не діє.',
        ],
      },
      pivo: {
        title: 'Пиво',
        summary: 'Жартівлива команда: зрідка випадає золоте пиво, яке збирається в профілі.',
        rules: [
          'Відкрити пиво можна раз на {cooldown} с.',
          'Шанс золотого пива {chance}. Воно показується алертом на оверлеї.',
          'Монети й досвід за пиво не дають.',
        ],
        tableTitle: 'Ступені золотого пива',
        tableHead: ['Ступінь', 'Скільки золотих потрібно'],
      },
      economy: {
        title: 'Монети й досвід',
        summary: 'Звідки в глядачів беруться монети й рівні.',
        rules: [
          'Досвід за повідомлення не частіше ніж раз на {cooldown} с: глядач {viewer}, фолловер {follower}, саб {subscriber}, стример {broadcaster}.',
          'VIP отримує ще +{vip}, founder +{founder}.',
          'За повідомлення монети не дають. Їх приносять рулетка, рибалка, вежа, стріки й обмін балів каналу.',
          'Стрік переглядів: нагорода на 3, 5, 7, а з 10 на кожному п’ятому. Це стрік × {xpPer} XP і стрік × {coinsPer} монет, повторно вдвічі менше.',
        ],
        tableTitle: 'Обмін балів каналу на монети',
        tableHead: ['Нагорода Twitch', 'Бали → монети'],
      },
      achievements: {
        title: 'Досягнення',
        summary: 'Значки за ігри та стріки. Видаються самі, ними хизуються в картці профілю.',
        rules: [
          'Ступінь рахується зі статистики глядача, вручну нічого видавати не треба.',
          'У картці профілю видно {slots} найрідкісніші значки.',
          'Усі досягнення глядача з прогресом є на його сторінці в розділі «Глядачі».',
        ],
        tableTitle: 'Які є досягнення',
        tableHead: ['Досягнення', 'Пороги ступенів'],
      },
    },
  },
};
