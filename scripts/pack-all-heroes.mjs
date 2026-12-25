import { execFileSync } from 'node:child_process';
import path from 'node:path';

const PACKER = path.resolve('scripts/pack-sprites.mjs');
const SCALE_900 = ['--flip', '--scale', '0.583', '--foot-y', '390'];
const NATIVE_480 = ['--native'];

// Manifest of all heroes to pack from _sprites-raw/ -> public/assets/heroes/
const JOBS = [
  // Native 480x480 (left-facing, exact frame counts — matches assassin/robber/thug)
  { src: '_sprites-raw/idk/goblin-male', out: 'public/assets/heroes/goblin-male', args: NATIVE_480 },
  { src: '_sprites-raw/idk/goblin-female', out: 'public/assets/heroes/goblin-female', args: NATIVE_480 },
  { src: '_sprites-raw/idk/chief-goblin', out: 'public/assets/heroes/chief-goblin', args: NATIVE_480 },

  // Evolving heroes (Lv 1 -> Lv 15 -> Lv 50)
  { src: '_sprites-raw/skeleton-warrior/1', out: 'public/assets/heroes/skeleton-warrior', args: SCALE_900 },
  { src: '_sprites-raw/skeleton-warrior/2', out: 'public/assets/heroes/skeleton-warrior/lv15', args: SCALE_900 },
  { src: '_sprites-raw/skeleton-warrior/3', out: 'public/assets/heroes/skeleton-warrior/lv50', args: SCALE_900 },

  { src: '_sprites-raw/skeleton-crusader/2', out: 'public/assets/heroes/skeleton-crusader', args: SCALE_900 },
  { src: '_sprites-raw/skeleton-crusader/3', out: 'public/assets/heroes/skeleton-crusader/lv15', args: SCALE_900 },
  { src: '_sprites-raw/skeleton-crusader/1', out: 'public/assets/heroes/skeleton-crusader/lv50', args: SCALE_900 },

  { src: '_sprites-raw/zombie-villager/3', out: 'public/assets/heroes/zombie-villager', args: SCALE_900 },
  { src: '_sprites-raw/zombie-villager/2', out: 'public/assets/heroes/zombie-villager/lv15', args: SCALE_900 },
  { src: '_sprites-raw/zombie-villager/1', out: 'public/assets/heroes/zombie-villager/lv50', args: SCALE_900 },

  { src: '_sprites-raw/bloody-alchemist/1', out: 'public/assets/heroes/bloody-alchemist', args: SCALE_900 },
  { src: '_sprites-raw/bloody-alchemist/3', out: 'public/assets/heroes/bloody-alchemist/lv15', args: SCALE_900 },
  { src: '_sprites-raw/bloody-alchemist/2', out: 'public/assets/heroes/bloody-alchemist/lv50', args: SCALE_900 },

  { src: '_sprites-raw/forest-ranger/1', out: 'public/assets/heroes/forest-ranger', args: SCALE_900 },
  { src: '_sprites-raw/forest-ranger/2', out: 'public/assets/heroes/forest-ranger/lv15', args: SCALE_900 },
  { src: '_sprites-raw/forest-ranger/3', out: 'public/assets/heroes/forest-ranger/lv50', args: SCALE_900 },

  { src: '_sprites-raw/golem/2', out: 'public/assets/heroes/golem', args: SCALE_900 },
  { src: '_sprites-raw/golem/1', out: 'public/assets/heroes/golem/lv15', args: SCALE_900 },
  { src: '_sprites-raw/golem/3', out: 'public/assets/heroes/golem/lv50', args: SCALE_900 },

  { src: '_sprites-raw/dark-oracle/1', out: 'public/assets/heroes/dark-oracle', args: SCALE_900 },
  { src: '_sprites-raw/dark-oracle/2', out: 'public/assets/heroes/dark-oracle/lv15', args: SCALE_900 },
  { src: '_sprites-raw/dark-oracle/3', out: 'public/assets/heroes/dark-oracle/lv50', args: SCALE_900 },

  { src: '_sprites-raw/minotaur/3', out: 'public/assets/heroes/minotaur', args: SCALE_900 },
  { src: '_sprites-raw/minotaur/1', out: 'public/assets/heroes/minotaur/lv15', args: SCALE_900 },
  { src: '_sprites-raw/minotaur/2', out: 'public/assets/heroes/minotaur/lv50', args: SCALE_900 },

  { src: '_sprites-raw/reaper-man/1', out: 'public/assets/heroes/reaper-man', args: SCALE_900 },
  { src: '_sprites-raw/reaper-man/2', out: 'public/assets/heroes/reaper-man/lv15', args: SCALE_900 },
  { src: '_sprites-raw/reaper-man/3', out: 'public/assets/heroes/reaper-man/lv50', args: SCALE_900 },

  { src: '_sprites-raw/seer/1', out: 'public/assets/heroes/seer', args: SCALE_900 },
  { src: '_sprites-raw/seer/2', out: 'public/assets/heroes/seer/lv15', args: SCALE_900 },
  { src: '_sprites-raw/seer/3', out: 'public/assets/heroes/seer/lv50', args: SCALE_900 },

  { src: '_sprites-raw/valkyrie/1', out: 'public/assets/heroes/valkyrie', args: SCALE_900 },
  { src: '_sprites-raw/valkyrie/3', out: 'public/assets/heroes/valkyrie/lv15', args: SCALE_900 },
  { src: '_sprites-raw/valkyrie/2', out: 'public/assets/heroes/valkyrie/lv50', args: SCALE_900 },

  { src: '_sprites-raw/necromancer-of-the-shadow/1', out: 'public/assets/heroes/necromancer', args: SCALE_900 },
  { src: '_sprites-raw/necromancer-of-the-shadow/2', out: 'public/assets/heroes/necromancer/lv15', args: SCALE_900 },
  { src: '_sprites-raw/necromancer-of-the-shadow/3', out: 'public/assets/heroes/necromancer/lv50', args: SCALE_900 },

  // Subscriber-only Fallen Angels (3 distinct heroes, no evolution)
  { src: '_sprites-raw/falen-angel/1', out: 'public/assets/heroes/fallen-maiden', args: SCALE_900 },
  { src: '_sprites-raw/falen-angel/2', out: 'public/assets/heroes/fallen-monk', args: SCALE_900 },
  { src: '_sprites-raw/falen-angel/3', out: 'public/assets/heroes/fallen-king', args: SCALE_900 },

  // Role-exclusive (mod: goblin, ogre; bot/supermod: orc)
  { src: '_sprites-raw/idk/goblin', out: 'public/assets/heroes/goblin', args: SCALE_900 },
  { src: '_sprites-raw/idk/ogre', out: 'public/assets/heroes/ogre', args: SCALE_900 },
  { src: '_sprites-raw/idk/orc', out: 'public/assets/heroes/orc', args: SCALE_900 },
];

const started = Date.now();
for (let i = 0; i < JOBS.length; i++) {
  const job = JOBS[i];
  console.log(`\n[${i + 1}/${JOBS.length}] ${job.out}`);
  execFileSync(process.execPath, [PACKER, job.src, job.out, ...job.args], { stdio: 'inherit' });
}
console.log(`\nAll ${JOBS.length} sprite sets packed in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
