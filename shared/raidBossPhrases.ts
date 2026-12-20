// Реплики арены рейд-босса: босс говорит облачком, герои кричат при вступлении. Фраз много, и берутся они
// из «колоды»: пока все не прозвучали, ни одна не повторяется, потом колода тасуется заново (первая фраза
// новой колоды не совпадает с последней старой).
export const BOSS_CALLS = [
  'Who dares challenge me?',
  'Do you have the courage?',
  'I will crush your heroes!',
  'Cowards! Join the fight!',
  'Type the command if you dare!',
  'I waited all day for this…',
  'Where is your bravery?',
  'My fists are getting bored!',
  'Too few mortals here!',
  'Will no one step forward?',
  'Come at me one by one!',
  'I do not bite. Much.',
  'I can smell the fear!',
  'Be bold, heroes!',
  'Let me warm up on you!',
  'Who is next?',
  'Fear me!',
  'Chat, are you still awake?',
  'I am ready. Are you?',
  'Bring your friends, this is easy!',
] as const;

export const BOSS_START = [
  'Let us begin!',
  'Time is up!',
  'Brace yourselves!',
  'Here we go!',
  'This is going to hurt!',
  'Shall we dance?',
] as const;

// По фазам: 1 - злится (меньше двух третей HP), 2 - последний рывок (меньше трети)
export const BOSS_PHASE: readonly [readonly string[], readonly string[]] = [
  ['Now you made me angry!', 'That actually stung!', 'Stop playing around!', 'Not bad, mortals!', 'Oh, it is on now!', 'You dare strike me?!'],
  ['I am not beaten yet!', 'Not a chance!', 'I will never fall!', 'Hold the line, mortals!', 'This is far from over!', 'We are just getting started!'],
];

export const BOSS_WON = ['Impossible…', 'I will be back!', 'How could this be…', 'Well fought.', 'My chest…', 'Fine, you win this round.'] as const;

export const BOSS_LOST = ['Too weak!', 'Ha-ha-ha!', 'Come back stronger!', 'Is that all?', 'Barely broke a sweat!', 'Back to town, heroes.'] as const;

export const HERO_CRIES = [
  'Charge!',
  'For the stream!',
  'You are done, boss!',
  'I am ready!',
  'Attack!',
  'Victory is ours!',
  'Hold on, boss!',
  'Time to dance!',
  'Game over, boss!',
  'For the chat!',
  'I am not afraid!',
  'Strike hard!',
  'Give me my blade!',
  'Who is the boss now?',
  'Mom, I am fighting!',
  'Watch this!',
  'Let us go!',
  'Break through!',
  'Easy win!',
  'One for all!',
  'I brought snacks!',
  'You are way too big!',
  'Aim for the head!',
  'For the coins!',
  'Fortune favors me!',
  'Incoming crit!',
  'Hold the formation!',
  'Surrender now!',
] as const;

// Тому, кто вступил первым
export const HERO_FIRST_CRIES = ['First in!', 'First blood!', 'Early bird gets the boss!', 'Leading the charge!'] as const;

// Колода без повторов: каждый вызов отдаёт следующую фразу, исчерпав колоду - тасует заново
export const createDeck = (items: readonly string[], rng: () => number = Math.random): (() => string) => {
  let pile: string[] = [];
  let last = '';
  const shuffle = (): string[] => {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const other = Math.floor(rng() * (index + 1));
      [copy[index], copy[other]] = [copy[other]!, copy[index]!];
    }
    // Не начинаем новую колоду с последней фразы старой
    if (copy.length > 1 && copy[copy.length - 1] === last) [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1]!, copy[0]!];
    return copy;
  };
  return () => {
    if (items.length === 0) return '';
    if (pile.length === 0) pile = shuffle();
    last = pile.pop() ?? '';
    return last;
  };
};
