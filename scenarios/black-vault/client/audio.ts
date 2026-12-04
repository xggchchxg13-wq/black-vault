/** Tape-deck audio: reference tones, key tones and the distorted voice, all made in the browser. */
let context: AudioContext | null = null;
const ctx = () => {
  context ??= new AudioContext();
  void context.resume();
  return context;
};

const recordings = import.meta.glob<string>('../assets/{mansour-1,handler-2,mansour-3,handler-4,handler-6}.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const recording = (file: string): string | undefined => recordings[`../assets/${file}.mp3`];
export const hasRecordings = Object.keys(recordings).length > 0;

export function tone(frequencies: number[], seconds: number, delay = 0) {
  const c = ctx();
  const at = c.currentTime + delay;
  for (const f of frequencies) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    osc.connect(gain).connect(c.destination);
    osc.start(at);
    osc.stop(at + seconds);
  }
}

/** Play the tape as the deck is currently set: wrong speed shifts it, wrong direction reverses it, wrong tone adds hiss. */
export async function playTape(opts: { rate: number; backwards: boolean; noise: number }) {
  const url = recording('handler-2');
  const c = ctx();
  let length = 3;
  if (url) {
    const buffer = await c.decodeAudioData(await (await fetch(url)).arrayBuffer());
    if (opts.backwards) for (let i = 0; i < buffer.numberOfChannels; i++) buffer.getChannelData(i).reverse();
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = opts.rate;
    source.connect(c.destination);
    source.start();
    length = buffer.duration / opts.rate;
  }
  if (opts.noise <= 0) return;
  const hiss = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = c.createBufferSource();
  const gain = c.createGain();
  gain.gain.value = Math.min(0.2, opts.noise * 0.035);
  source.buffer = hiss;
  source.connect(gain).connect(c.destination);
  source.start();
}
