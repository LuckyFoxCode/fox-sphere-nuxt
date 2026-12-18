import Phaser from 'phaser';
import { computeCanvasBackingSize } from '~/utils/overlayScale';
import { RAID_ARENA_HEIGHT, RAID_ARENA_WIDTH, RaidBossScene } from './RaidBossScene';

// Своя маленькая игра под арену рейд-босса: прозрачный холст, ввода и звука нет. Она не зависит ни от
// полосы героев, ни от башни, поэтому босса можно включить отдельно.
export const createRaidBossGame = (
  parent: HTMLElement,
  overlayScale = 1,
): Promise<{ game: Phaser.Game; scene: RaidBossScene }> =>
  new Promise((resolve) => {
    const { width, height, renderScale } = computeCanvasBackingSize(
      RAID_ARENA_WIDTH,
      RAID_ARENA_HEIGHT,
      overlayScale,
      window.devicePixelRatio || 1,
    );
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      transparent: true,
      banner: false,
      audio: { noAudio: true },
      disableContextMenu: true,
      input: { mouse: false, touch: false, keyboard: false, gamepad: false },
      scale: { mode: Phaser.Scale.NONE, width, height },
      // `game` присваивается после конструктора, а сцена может создаться раньше: ждём микрозадачу
      scene: [new RaidBossScene((scene) => queueMicrotask(() => resolve({ game, scene })), renderScale)],
    });
  });
