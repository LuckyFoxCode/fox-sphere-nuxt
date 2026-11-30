import Phaser from 'phaser';
import { RAID_ARENA_HEIGHT, RAID_ARENA_WIDTH, RaidBossScene } from './RaidBossScene';

// Своя маленькая игра под арену рейд-босса: прозрачный холст, ввода и звука нет. Она не зависит ни от
// полосы героев, ни от башни, поэтому босса можно включить отдельно.
export const createRaidBossGame = (parent: HTMLElement): Promise<{ game: Phaser.Game; scene: RaidBossScene }> =>
  new Promise((resolve) => {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      transparent: true,
      banner: false,
      audio: { noAudio: true },
      disableContextMenu: true,
      input: { mouse: false, touch: false, keyboard: false, gamepad: false },
      scale: { mode: Phaser.Scale.NONE, width: RAID_ARENA_WIDTH, height: RAID_ARENA_HEIGHT },
      // `game` присваивается после конструктора, а сцена может создаться раньше: ждём микрозадачу
      scene: [new RaidBossScene((scene) => queueMicrotask(() => resolve({ game, scene })))],
    });
  });
