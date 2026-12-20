// Цифры на тайлах, по символу на тайл: `ММ:СС`, а от часа `ЧЧ:ММ` (как в старом оверлее)
export const timerDigits = (totalSeconds: number): string[] => {
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return (totalSeconds >= 3600 ? `${pad(hours)}:${pad(minutes)}` : `${pad(minutes)}:${pad(seconds)}`).split('');
};

// Громкость звука окончания (из старого fox-sphere); точнее настраивается в микшере OBS
export const TIMER_SOUND = '/assets/sound/timer-off.wav';
export const TIMER_SOUND_VOLUME = 0.5;
