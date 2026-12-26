// Английский, язык по умолчанию. Где у старого fox-sphere был английский текст (уровни, follow,
// рейд, кошелёк, рулетка), он взят как есть; рыбалка и профиль переведены.
import type { BotMessages } from './types';

export const en: BotMessages = {
  levelUp: (name, lvl) => `⚡ @${name} leveled up to Level ${lvl}! 🚀 GG!`,
  streamLevelUp: (lvl) => `⚡ STREAM LEVEL UP! We are now Level ${lvl}! Keep spamming those messages! 🚀`,
  follow: (name) => `🎉 Thanks for the follow, @${name}! Welcome to the Foxsphere family! 🚀`,
  raid: (name, viewers) => `⚡ @${name} just raided with ${viewers} viewers! Welcome to the Sphere! 🦊🌐✨`,
  coins: (name, coins) => `💰 Wallet • @${name} ➔ ${coins} Coins 🪙`,
  site: (name, url) => `🌐 @${name}, the channel site (profile, leaderboards, games): ${url}`,
  profile: (name, { lvl, xp, xpToNext, coins, rank }) =>
    `@${name}: level ${lvl}, XP ${xp}/${xpToNext} to the next one, coins ${coins}, rank #${rank}`,
  spin: {
    cooldown: (name, seconds, prefix) => `⏳ @${name}, not so fast! ${prefix}spin again in ${seconds}s`,
    notEnough: (name, price, have) => `@${name}, not enough coins: you need ${price}, you have ${have}`,
    coins: (name, coins) => `💰 @${name} fished out ${coins} coins!`,
    xp: (name, xp) => `⚡ @${name} grabbed ${xp} XP!`,
    jackpotAnnounce: (name) => `👑 @${name} HITS THE JACKPOT!`,
    jackpotResult: (name, coins, bank) => `🎰 @${name} takes ${coins} jackpot coins! Bank updated: ${bank}`,
    statsNone: (name, prefix) => `@${name}, you haven't spun yet — hit ${prefix}spin! 🎰`,
    stats: (name, spins, win, loss) => `🎰 @${name}: spun ${spins} times, won ${win}, lost ${loss}`,
  },
  fish: {
    cast: (name) => `@${name} cast the line…`,
    already: (name) => `@${name}, you're already fishing`,
    cooldown: (name, seconds) => `⏳ @${name}, the rod isn't ready — try again in ${seconds}s`,
    empty: [
      (name) => `🎣 @${name} — a bite, and it slipped off the hook!`,
      (name) => `🎣 @${name} — there was a bite, but the hook came up empty…`,
      (name) => `🎣 @${name} — a tug, the line snapped and the catch got away`,
    ],
    coins: [
      (name, coins) => `🎣 @${name} — a bite, and it's landed! +${coins} coins`,
      (name, coins) => `🎣 @${name} — pulled out a fish worth +${coins} coins!`,
      (name, coins) => `🎣 @${name} — fish on the hook, +${coins} coins 🎉`,
    ],
    xp: (name, xp) => `⚡ @${name} — a bite! Caught +${xp} XP`,
    bank: (name, coins) => `🎣 @${name} — a bite! Pulled out a chest: ${coins} coins went to the jackpot`,
  },
  tower: {
    queued: (name, position) => `🗼 @${name}, your hero is in the tower queue: place ${position}`,
    alreadyQueued: (name) => `@${name}, you are already in the tower queue`,
    noAttempts: (name, max) => `@${name}, no tower attempts left today (${max} per day). Come back tomorrow!`,
    complete: (name) => `🏆 @${name}, your hero has cleared the whole tower. New floors are coming!`,
    won: (name, hero, floor, enemy, coins, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} hero XP${levelUp ? `, level ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `🗼 @${name}: ${hero} beat ${enemy} on floor ${floor}! +${coins} coins${xpPart ? `, ${xpPart}` : ''}. Attempts left: ${left}`;
    },
    lost: (name, hero, floor, enemy, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} hero XP${levelUp ? `, level ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `💀 @${name}: ${hero} lost to ${enemy} on floor ${floor}.${xpPart ? ` ${xpPart}.` : ''} Attempts left: ${left}`;
    },
    conquered: (name, hero, coins, accountXp) =>
      `👑 TOWER CONQUEROR! @${name} (${hero}) cleared Floor 100 and earned ${coins} coins and +${accountXp} XP! 🏆`,
    partyUsage: (name, prefix) => `@${name}, type: ${prefix}tower, ${prefix}tower party @nick, or ${prefix}tower party bot`,
    partyNotBossFloor: (name, floor) =>
      `@${name}, party mode only works on boss floors (current floor: ${floor})`,
    partyNeedSoloFail: (name, floor, prefix) =>
      `@${name}, try the Floor ${floor} boss solo first (${prefix}tower) — party unlocks after a solo defeat`,
    partyNoLimit: (name, max) =>
      `@${name}, you've reached today's party limit (${max} per day). Come back tomorrow!`,
    partyNotFound: (name, target) =>
      `@${name}, I don't know ${target}: they must write in chat at least once`,
    partyCannotInvite: (name, target) => `@${name}, you can't invite ${target} to a party`,
    partyBusy: (name) => `@${name}, you already have an open invite or challenge`,
    partyHelperBusy: (name, helper) => `@${name}, ${helper} is busy with another challenge or invite`,
    partyBotNotEnough: (name, cost, have) =>
      `@${name}, a mercenary costs ${cost} coins and you have ${have}`,
    partyInvited: (host, hero, floor, boss, helper, seconds, prefix) =>
      `🛡️ @${host} (${hero}) invites @${helper} to fight boss ${boss} (Floor ${floor})! ${prefix}accept to join, ${prefix}deny to decline (${seconds}s)`,
    partyExpired: (host, helper) =>
      `⌛ @${host}, @${helper} didn't answer in time — invite expired, no attempt spent`,
    partyDeclined: (host, helper) =>
      `🏳️ @${helper} declined the party invite from @${host}. No attempt spent`,
    partyAcceptFailed: (helper, host) =>
      `@${helper}, party fight with @${host} cancelled: no attempts left or floor already cleared`,
    partyWon: (host, hero, helper, helperHero, floor, boss, coins, xp, levelUp, left, helperCoins, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} hero XP${levelUp ? `, level ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      const helperPart = helperCoins > 0 ? ` · @${helper} gets +${helperCoins} coins for helping!` : '';
      return `🛡️ @${host} (${hero}) + ${helper} (${helperHero}) beat boss ${boss} on Floor ${floor}! +${coins} coins${xpPart ? `, ${xpPart}` : ''}. Attempts left: ${left}${helperPart}`;
    },
    partyLost: (host, hero, helper, helperHero, floor, boss, xp, levelUp, left, accountXp = 0) => {
      const xpPart =
        xp > 0
          ? `+${xp} hero XP${levelUp ? `, level ${levelUp}!` : ''}${accountXp > 0 ? `, +${accountXp} XP` : ''}`
          : accountXp > 0
            ? `+${accountXp} XP`
            : '';
      return `💀 @${host} (${hero}) + ${helper} (${helperHero}) lost to boss ${boss} on Floor ${floor}.${xpPart ? ` ${xpPart}.` : ''} Attempts left: ${left}`;
    },
  },
  raidBoss: {
    appeared: (kind, by, boss, seconds, prefix, modifier) =>
      `⚔️ ${kind === 'raid' && by ? `A boss came along with the raid from @${by}:` : kind === 'points' && by ? `@${by} summons a boss:` : 'A boss has arrived:'} ${boss}${modifier ? ` [${modifier}]` : ''}! Type ${prefix}boss to join the fight: ${seconds}s`,
    cancelled: (boss) => `💨 ${boss} waited for nobody and left. At least two fighters are needed`,
    won: (boss, count, pot, lastHit, top, topDamage) =>
      `🏆 ${boss} is down! Fighters: ${count}, pot ${pot} coins${lastHit ? `. Last hit: @${lastHit}` : ''}${top ? `. Most damage: @${top} (${topDamage})` : ''}`,
    lost: (boss, count, coinsEach) => `💀 ${boss} held out: ${count} fighters were not enough. ${coinsEach} coins each for bravery`,
    busy: (name) => `@${name}, a boss is already on the arena`,
  },
  duel: {
    usage: (name, prefix) => `@${name}, type: ${prefix}duel @nick or ${prefix}duel bot`,
    notFound: (name, target) => `@${name}, I don't know ${target}: they must write in chat at least once`,
    cannotChallenge: (name, target) => `@${name}, you can't challenge ${target}`,
    notEnough: (name, stake, have) => `@${name}, the stake is ${stake} coins and you have ${have}`,
    opponentBroke: (name, opponent, stake) => `@${name}, ${opponent} doesn't have ${stake} coins for the stake`,
    busy: (name) => `@${name}, you already have an open challenge`,
    opponentBusy: (name, opponent) => `@${name}, ${opponent} is busy with another duel`,
    challenge: (name, hero, level, opponent, stake, seconds, prefix) =>
      `⚔️ @${name} (${hero}, lvl ${level}) challenges @${opponent} to a duel! Stake ${stake} coins, winner takes all. ${prefix}accept to fight, ${prefix}deny to refuse (${seconds}s)`,
    expired: (name, opponent) => `⌛ @${name}, ${opponent} didn't answer, the challenge expired. No coins were taken`,
    nothingToAccept: (name) => `@${name}, nobody has challenged you`,
    declined: (challenger, opponent) => `🏳️ @${opponent} declined the duel with @${challenger}. No coins were taken`,
    acceptFailed: (name, who, stake) => `@${name}, duel cancelled: ${who} doesn't have ${stake} coins. Nothing was taken`,
    fought: (winner, winnerHero, winnerLevel, loser, loserHero, loserLevel, pot) =>
      `⚔️ @${winner} (${winnerHero}, lvl ${winnerLevel}) beat @${loser} (${loserHero}, lvl ${loserLevel}) and took ${pot} coins!`,
    botNoFights: (name, max) => `@${name}, no bot fights left today (${max} per day). Come back tomorrow!`,
    botWon: (name, hero, botHero, streak, left, xp, levelUp) =>
      `🤖 @${name}: ${hero} beat the bot (${botHero})! Stake returned. Streak: ${streak}. Fights left: ${left}. +${xp} hero XP${levelUp ? `, level ${levelUp}!` : ''}`,
    botLost: (name, hero, botHero, stake, left, xp, levelUp) =>
      `🤖 @${name}: ${hero} lost to the bot (${botHero}). ${stake} coins went to the roulette bank. Fights left: ${left}. +${xp} hero XP${levelUp ? `, level ${levelUp}!` : ''}`,
  },
  hero: {
    buyUsage: (name, prefix) => `@${name}, type: ${prefix}buy hero <hero name> or ${prefix}buy fruit`,
    fruitBought: (name, hero, level, price, coinsAfter) =>
      `🍎 @${name}: ${hero} ate a growth fruit and is now level ${level}! -${price} coins, ${coinsAfter} left`,
    fruitNotEnough: (name, hero, price, have, shortfall) =>
      `@${name}, a fruit for ${hero} costs ${price}, you have ${have}: ${shortfall} short`,
    fruitMaxLevel: (name, hero) => `@${name}, ${hero} is already at the maximum level`,
    useUsage: (name, prefix) => `@${name}, type: ${prefix}use hero <hero name>`,
    unknown: (name, heroes) => `@${name}, no such hero. Available: ${heroes}`,
    alreadyOwned: (name, hero) => `@${name}, you already own ${hero}`,
    notEnough: (name, hero, price, have, shortfall) =>
      `@${name}, ${hero} costs ${price}, you have ${have}: ${shortfall} short`,
    bought: (name, hero, price, coinsAfter, prefix) =>
      price === 0
        ? `🎁 @${name} got the hero ${hero}! Equip it: ${prefix}use hero ${hero.toLowerCase()}`
        : `🛒 @${name} bought the hero ${hero} for ${price}, ${coinsAfter} left. Equip it: ${prefix}use hero ${hero.toLowerCase()}`,
    notOwned: (name, hero, prefix) => `@${name}, you don't own ${hero} yet: ${prefix}buy hero ${hero.toLowerCase()}`,
    alreadyActive: (name, hero) => `@${name}, ${hero} is already your hero`,
    equipped: (name, hero) => `⚔️ @${name} now plays as ${hero}`,
    roleOnly: (name, hero, access, prefix) =>
      `@${name}, ${hero} is not for sale — it's free for ${access === 'sub' ? 'Twitch subscribers' : access === 'mod' ? 'moderators' : 'the channel bot'}. Equip: ${prefix}use hero ${hero.toLowerCase()}`,
    accessDenied: (name, hero, access) =>
      `@${name}, ${hero} is only available for ${access === 'sub' ? 'Twitch subscribers' : access === 'mod' ? 'moderators' : 'the channel bot'}`,
    skinUsage: (name, prefix, tiers) => `@${name}, type: ${prefix}use skin <${tiers}|auto>`,
    skinNoEvolutions: (name, hero) => `@${name}, ${hero} has no evolution skins`,
    skinLocked: (name, hero, needLevel, currentLevel) =>
      `@${name}, the level ${needLevel} skin for ${hero} is locked (current level: ${currentLevel})`,
    skinChanged: (name, hero, stage) =>
      stage === null
        ? `✨ @${name}: ${hero} skin set to auto (highest unlocked)`
        : `✨ @${name}: equipped skin #${stage} for ${hero}`,
    ascendNotEligible: (name, hero) =>
      `@${name}, ascension is only for the 6 basic heroes — ${hero} already scales automatically with level`,
    ascendNeedLevel: (name, hero, needLevel, currentLevel) =>
      `@${name}, ${hero} must reach level ${needLevel} to ascend (current level: ${currentLevel})`,
    ascendMax: (name, hero) => `@${name}, ${hero} is already at max ascension (★★)`,
    ascendNotEnough: (name, hero, stars, price, have, shortfall) =>
      `@${name}, ascending ${hero} to ${stars} costs ${price} coins, you have ${have}: ${shortfall} short`,
    ascendDone: (name, hero, stars, passiveTier, price, coinsAfter) =>
      `⭐ @${name}: ${hero} ascended to ${stars}! Stats boosted, passive upgraded to Tier ${passiveTier}. -${price} coins, ${coinsAfter} left`,
    shop: (name, items, prefix) =>
      `🛒 @${name}, heroes: ${items.map((item) => `${item.name} — ${item.price === 0 ? 'free' : item.price}`).join(', ')}. Buy: ${prefix}buy hero <name>`,
  },
  pivo: {
    regular: [
      (name) => `🍺 @${name} cracks open a cold one. Cheers!`,
      (name) => `🍻 @${name} raises a toast to the Sphere! 🦊`,
      (name) => `🧊 Drinks on @${name}! Chat, say thanks!`,
      (name) => `🍺 @${name} shares a round with the whole chat. Salud!`,
      (name) => `⚡ A wild beer appears! @${name} picked it up. It's super effective!`,
    ],
    golden: (name) => `👑✨ GOLDEN BEER! @${name} found the legendary brew! 🍺`,
  },
  vip: {
    added: (mod, name) => `🎉 NEW VIP ALERT! 🎉 @${mod} has just made @${name} a VIP! Drop some hype in the chat! 💎✨`,
    removed: (mod, name) => `✨ VIP status removed: @${mod} has updated @${name}'s permissions.`,
    usage: (name, prefix, command) => `@${name}, please specify a username: ${prefix}${command} <username>`,
    notFound: (name) => `User @${name} not found on Twitch.`,
    denied: (name) => `@${name}, you don't have permission to use this command!`,
    failed: (name) => `⚠️ @${name}, Twitch didn't accept the change. Try again later.`,
  },
  founder: {
    added: (mod, name) => `🏅 @${mod} has made @${name} a founder! The message XP bonus is on. 🎉`,
    removed: (mod, name) => `✨ Founder status removed: @${mod} has updated @${name}'s permissions.`,
    usage: (name, prefix, command) => `@${name}, please specify a username: ${prefix}${command} <username>`,
    notFound: (name) => `User @${name} not found on Twitch.`,
    denied: (name) => `@${name}, you don't have permission to use this command!`,
    failed: (name) => `⚠️ @${name}, couldn't change the status. Try again later.`,
  },
  reward: (name, title) => `🎁 @${name} redeems "${title}"! Thanks for spending your points! 💜`,
  exchange: (name, title, coins) => `💰 @${name} exchanged channel points: "${title}" → +${coins} coins!`,
  leaderboard: (name, top, yourRank) => `🏆 @${name} flexes the leaderboard! Top 5 by XP: ${top}${yourRank ? ` You are #${yourRank}.` : ''}`,
  denied: (name) => `@${name}, you don't have permission to use this command!`,
  xpBoost: {
    started: (name, minutes, multiplier) => `⚡ @${name} activated an XP ×${multiplier} boost for ${minutes} minutes! 🚀`,
    usage: (name, prefix, min, max) => `@${name}, usage: ${prefix}xpboost <${min}-${max}> — duration in minutes, or ${prefix}xpboost off.`,
    cancelled: (name) => `⚡ @${name} cancelled the XP boost! 🛑`,
    noActive: (name) => `@${name}, there is no active XP boost to cancel.`,
  },
  timer: {
    started: (name, minutes, title) => `@${name}, timer "${title}" started for ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}! ⏳`,
    usage: (name, prefix) => `@${name}, time must be a number! Example: ${prefix}timer 60 cyan My cool timer`,
    stopped: (name) => `@${name}, timer stopped. ⏹️`,
  },
  task: {
    current: (name, title, done, total) => `@${name}, current focus: "${title}" (${done}/${total})`,
    allDone: (name, done, total) => `@${name}, all focus tasks are done! (${done}/${total}) ✅`,
    empty: (name, prefix) => `@${name}, the focus list is empty. Mods can add one with ${prefix}settask <text>.`,
    added: (name, title, count, max) => `@${name}, added task (${count}/${max}): "${title}".`,
    full: (name, max, prefix) => `@${name}, the task list is full (max ${max}). Clear completed items or run ${prefix}settask clear.`,
    cleared: (name) => `@${name}, focus list cleared.`,
    completed: (name, title, done, total) => `@${name}, completed "${title}" (${done}/${total})! ✅`,
    alreadyAllDone: (name) => `@${name}, every task on the list is already done!`,
    notFound: (name, index, total) => `@${name}, task #${index} does not exist (1–${total}).`,
    usage: (name, prefix) => `@${name}, usage: ${prefix}settask <text> | ${prefix}settask clear`,
  },
  counter: {
    show: (name, label, value) => `@${name}, ${label}: ${value}`,
    empty: (name, prefix) => `@${name}, no counter is active right now. Mods can set one with ${prefix}count <label>.`,
    updated: (name, label, value) => `@${name}, ${label}: ${value}`,
    reset: (name, label) => `@${name}, reset "${label}" to 0.`,
    cleared: (name) => `@${name}, counter hidden.`,
    usage: (name, prefix) => `@${name}, usage: ${prefix}count [label | number | <number> <label> | reset | clear] · ${prefix}count+ [n] · ${prefix}count- [n]`,
  },
  chestAlert: {
    label: 'treasure chest',
    toBank: (coins) => `+${coins} coins to the bank`,
  },
  lottery: {
    ticketEarned: (name) => `🎉 @${name} earned enough weekly XP and received a VIP Lottery Ticket! Good luck! 🎫✨`,
    ticketHave: (name) => `🎫 @${name}, you already have your weekly VIP Lottery Ticket! Sit back and relax. 🎉`,
    ticketProgress: (name, xp, threshold) =>
      `💪 @${name}, you've earned ${xp}/${threshold} XP for the weekly VIP Lottery. ${threshold - xp} XP to go for your VIP Lottery Ticket! 🎟️`,
    alreadyRunning: (name) => `@${name}, the lottery is already running — hold on to your tickets! 🎰`,
    start: '🎰 Weekly Lottery Started! Drawing the VIP winners on the overlay... 🎰',
    final: '✨ All VIP statuses are handed out, winners are on screen! See you next week! ✨',
    vipFailed: (name) => `⚠️ Failed to grant VIP to @${name}. The channel might be out of VIP slots!`,
    postponed: '⚠ No one managed to get a Lottery Ticket this week. The lottery is postponed! 💪',
    noTicketsYet: '⚠ No one has earned a Lottery Ticket yet this week. Be the first! 💪',
    totalTickets: (count) => `📊 Total VIP ticket holders this week: ${count} users.`,
    ticketList: (names, count, threshold) =>
      `🎟️ VIP lottery participants: ${count} people: ${names}. ✨ Earn ${threshold} XP before the end of the week!`,
  },
  lotteryScene: {
    label: 'weekly draw',
    title: 'VIP lottery',
    intro: 'the draw begins',
    drawing: 'drawing the winners…',
    finale: 'new VIPs of the week',
    entries: 'entries',
    newVip: 'new vip',
    extended: 'extended',
    until: 'vip until the next draw',
    listLabel: 'weekly tickets',
    listTitle: (count) => `${count} ticket holders`,
    more: (count) => `+${count} more`,
    ticketLabel: 'lottery ticket',
    ticketDetail: 'good luck in the weekly draw',
  },
};
