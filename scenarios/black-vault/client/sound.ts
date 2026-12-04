// Small synthesized effects: no audio files to download. Silently does nothing if audio is unavailable.
let ctx: AudioContext | null = null;

function tone(freq: number, at: number, length: number, type: OscillatorType, volume: number) {
  try {
    ctx ??= new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + at;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  } catch {
    /* no audio */
  }
}

export const sound = {
  tick: () => tone(1800, 0, 0.03, 'square', 0.03),
  wrong: () => {
    tone(140, 0, 0.18, 'sawtooth', 0.08);
    tone(110, 0.12, 0.25, 'sawtooth', 0.08);
  },
  unlock: () => {
    tone(300, 0, 0.06, 'square', 0.1);
    tone(180, 0.09, 0.14, 'square', 0.12);
    tone(660, 0.3, 0.5, 'sine', 0.08);
  },
};
