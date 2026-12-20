// Команды музыкального плеера в чате: !song (для всех) и !skip (стример и модеры).
import { codeCommand } from '../../../shared/commands';
import { formatTrackTime } from '../../../shared/music';
import { getMusicOverlayState, skipMusic } from '../stream/music';
import type { CommandRegistry } from './registry';

export const registerMusicCommands = (registry: CommandRegistry) => {
  registry.register({
    ...codeCommand('song'),
    cooldownMs: 5000,
    cooldownScope: 'global',
    run: async ({ reply }) => {
      const { current } = getMusicOverlayState();
      if (!current) {
        await reply('Сейчас музыка не играет.');
        return;
      }
      const source =
        current.source === 'request' && current.requestedBy
          ? `заказ @${current.requestedBy}`
          : current.playlistTitle
            ? `плейлист «${current.playlistTitle}»`
            : 'плейлист';
      const status = current.isPlaying ? '' : ' (на паузе)';
      await reply(`🎵 ${current.title} — ${current.channelTitle} [${formatTrackTime(current.durationSec)}] · ${source}${status}`);
    },
  });

  registry.register({
    ...codeCommand('skip'),
    cooldownMs: 2000,
    cooldownScope: 'global',
    run: async ({ roles, reply }) => {
      if (!roles.isBroadcaster && !roles.isMod) return;
      const { skippedTitle } = await skipMusic();
      if (!skippedTitle) {
        await reply('Пропускать нечего — плеер пустой.');
        return;
      }
      await reply(`⏭ Пропущено: ${skippedTitle}`);
    },
  });
};
