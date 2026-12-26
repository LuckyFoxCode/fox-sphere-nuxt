// Процедурный звук боевого горна через Web Audio API при появлении рейд-босса
// (таймер, баллы канала, админка — но НЕ Twitch Raid, чтобы не перебивать алерт рейда).
// Без внешних аудиофайлов: тёплый низкий удар барабана + двутонный медный рог.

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

export const playRaidBossHorn = (volumePercent = 75): void => {
  const clamped = Math.max(0, Math.min(100, volumePercent));
  if (clamped <= 0) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const masterLevel = (clamped / 100) * 0.22;
  const now = ctx.currentTime + 0.02;

  // 1. Глубокий глухой удар боевого барабана на входе (115 Hz -> 46 Hz)
  const drumOsc = ctx.createOscillator();
  const drumGain = ctx.createGain();
  drumOsc.type = 'sine';
  drumOsc.frequency.setValueAtTime(115, now);
  drumOsc.frequency.exponentialRampToValueAtTime(46, now + 0.32);
  drumGain.gain.setValueAtTime(0.0001, now);
  drumGain.gain.linearRampToValueAtTime(masterLevel * 1.15, now + 0.015);
  drumGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
  drumOsc.connect(drumGain);
  drumGain.connect(ctx.destination);
  drumOsc.start(now);
  drumOsc.stop(now + 0.38);

  // 2. Двутонный медный горн (D3 -> A3, квинта) через тёплый lowpass-фильтр
  const hornFilter = ctx.createBiquadFilter();
  hornFilter.type = 'lowpass';
  hornFilter.frequency.setValueAtTime(420, now + 0.05);
  hornFilter.frequency.linearRampToValueAtTime(920, now + 0.42);
  hornFilter.frequency.exponentialRampToValueAtTime(480, now + 1.25);
  hornFilter.Q.setValueAtTime(1.4, now + 0.05);
  hornFilter.connect(ctx.destination);

  const notes = [
    { freq: 146.83, start: 0.06, duration: 0.42, gain: 0.72 },
    { freq: 220.0, start: 0.34, duration: 0.9, gain: 0.85 },
  ] as const;

  for (const note of notes) {
    const start = now + note.start;
    const end = start + note.duration;

    // Пара чуть расстроенных осцилляторов даёт «хор» живого медного рога
    for (const layer of [
      { type: 'sawtooth' as OscillatorType, detune: -5, weight: 0.55 },
      { type: 'triangle' as OscillatorType, detune: 5, weight: 0.75 },
    ]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = layer.type;
      osc.frequency.setValueAtTime(note.freq, start);
      osc.detune.setValueAtTime(layer.detune, start);

      const peak = masterLevel * note.gain * layer.weight;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.08);
      gain.gain.setValueAtTime(peak * 0.88, end - 0.24);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(hornFilter);
      osc.start(start);
      osc.stop(end + 0.03);
    }
  }
};
