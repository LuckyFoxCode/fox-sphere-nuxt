import type { ReactionCategoryId, ReactionIntensity } from '#shared/reactions';

// Процедурный синтез узнаваемых мягких UI-звуков через Web Audio API (без сторонних аудиофайлов).
// У каждой из 7 групп свой регистр, ритм и огибающая высоты, чтобы эмоции легко различались на слух.

type NoteSpec = {
  freq: number;
  /** Плавный слайд высоты к концу ноты (для смешка, вздоха F, свинга) */
  endFreq?: number;
  startSec: number;
  durationSec: number;
  type: OscillatorType;
  gain?: number;
};

type SoundDesign = {
  cutoffHz: number;
  base: readonly NoteSpec[];
  extraLv3: readonly NoteSpec[];
};

const DESIGNS: Record<ReactionCategoryId, SoundDesign> = {
  // Смех: 3 быстрых игривых пузырька с подскоком высоты вверх
  laugh: {
    cutoffHz: 2600,
    base: [
      { freq: 440, endFreq: 620, startSec: 0, durationSec: 0.085, type: 'sine', gain: 0.9 },
      { freq: 540, endFreq: 760, startSec: 0.08, durationSec: 0.085, type: 'sine', gain: 0.9 },
      { freq: 660, endFreq: 940, startSec: 0.16, durationSec: 0.12, type: 'triangle', gain: 0.85 },
    ],
    extraLv3: [
      { freq: 880, endFreq: 1240, startSec: 0.24, durationSec: 0.16, type: 'sine', gain: 0.75 },
    ],
  },
  // Хайп: стремительная восходящая фанфара-арпеджио
  hype: {
    cutoffHz: 3200,
    base: [
      { freq: 440, startSec: 0, durationSec: 0.09, type: 'triangle', gain: 0.75 },
      { freq: 554.37, startSec: 0.055, durationSec: 0.1, type: 'triangle', gain: 0.8 },
      { freq: 659.25, startSec: 0.11, durationSec: 0.12, type: 'triangle', gain: 0.85 },
      { freq: 880, startSec: 0.165, durationSec: 0.24, type: 'sine', gain: 0.95 },
    ],
    extraLv3: [
      { freq: 1108.73, startSec: 0.21, durationSec: 0.28, type: 'sine', gain: 0.7 },
      { freq: 1318.51, startSec: 0.25, durationSec: 0.3, type: 'sine', gain: 0.65 },
    ],
  },
  // GG: уверенный игровой джингл «победа / успех» (аккорд мажорной квинты)
  gg: {
    cutoffHz: 2400,
    base: [
      { freq: 392, startSec: 0, durationSec: 0.12, type: 'triangle', gain: 0.85 },
      { freq: 523.25, startSec: 0.09, durationSec: 0.24, type: 'triangle', gain: 0.85 },
      { freq: 783.99, startSec: 0.09, durationSec: 0.26, type: 'sine', gain: 0.7 },
    ],
    extraLv3: [
      { freq: 1046.5, startSec: 0.18, durationSec: 0.28, type: 'sine', gain: 0.7 },
    ],
  },
  // Боль / F: узнаваемый мягкий комичный нисходящий слайд («ууу-ааа»)
  fail: {
    cutoffHz: 1500,
    base: [
      { freq: 370, endFreq: 311, startSec: 0, durationSec: 0.17, type: 'triangle', gain: 0.9 },
      { freq: 311, endFreq: 220, startSec: 0.15, durationSec: 0.32, type: 'sawtooth', gain: 0.45 },
    ],
    extraLv3: [
      { freq: 220, endFreq: 164.81, startSec: 0.3, durationSec: 0.34, type: 'triangle', gain: 0.75 },
    ],
  },
  // Любовь: высокий нежный хрустальный перезвон арфы с длинным хвостом
  love: {
    cutoffHz: 3600,
    base: [
      { freq: 880, startSec: 0, durationSec: 0.28, type: 'sine', gain: 0.7 },
      { freq: 1108.73, startSec: 0.07, durationSec: 0.32, type: 'sine', gain: 0.65 },
      { freq: 1318.51, startSec: 0.14, durationSec: 0.36, type: 'sine', gain: 0.65 },
    ],
    extraLv3: [
      { freq: 1760, startSec: 0.21, durationSec: 0.42, type: 'sine', gain: 0.55 },
    ],
  },
  // Вайб / музыка: тёплый низкий пружинистый синтовый грув
  vibe: {
    cutoffHz: 1800,
    base: [
      { freq: 196, endFreq: 220, startSec: 0, durationSec: 0.11, type: 'triangle', gain: 0.95 },
      { freq: 293.66, startSec: 0.11, durationSec: 0.09, type: 'triangle', gain: 0.85 },
      { freq: 392, endFreq: 440, startSec: 0.2, durationSec: 0.18, type: 'sine', gain: 0.9 },
    ],
    extraLv3: [
      { freq: 587.33, startSec: 0.28, durationSec: 0.22, type: 'triangle', gain: 0.7 },
    ],
  },
  // Эмоуты канала: фирменный тёплый «лисий» двойной перезвон
  channel: {
    cutoffHz: 2800,
    base: [
      { freq: 587.33, startSec: 0, durationSec: 0.13, type: 'sine', gain: 0.8 },
      { freq: 880, startSec: 0.09, durationSec: 0.22, type: 'triangle', gain: 0.8 },
    ],
    extraLv3: [
      { freq: 1174.66, startSec: 0.16, durationSec: 0.28, type: 'sine', gain: 0.7 },
    ],
  },
};

let audioCtx: AudioContext | null = null;

const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
};

export const playReactionSound = (
  category: ReactionCategoryId,
  intensity: ReactionIntensity,
  volumePercent: number,
): void => {
  const clamped = Math.max(0, Math.min(100, volumePercent));
  if (clamped <= 0) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const design = DESIGNS[category] ?? DESIGNS.channel;
  const notes = intensity >= 3 ? [...design.base, ...design.extraLv3] : design.base;

  // Мягкий потолок громкости, чтобы 100% не резало уши на стриме
  const masterLevel = (clamped / 100) * (intensity >= 3 ? 0.24 : 0.18);
  const now = ctx.currentTime + 0.01;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(
    intensity >= 3 ? Math.round(design.cutoffHz * 1.15) : design.cutoffHz,
    now,
  );
  filter.Q.setValueAtTime(0.9, now);
  filter.connect(ctx.destination);

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const start = now + note.startSec;
    const end = start + note.durationSec;

    osc.type = note.type;
    osc.frequency.setValueAtTime(note.freq, start);
    if (note.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(note.endFreq, end);
    }

    const peak = masterLevel * (note.gain ?? 1);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(filter);

    osc.start(start);
    osc.stop(end + 0.02);
  }
};
