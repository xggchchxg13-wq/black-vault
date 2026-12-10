// Sound for The Perfumer's Will: short effects and one ambience bed rendered with earshot (design/perfumers-will/audio.md),
// plus the music box, synthesised live from the pins on screen.
// Every call is safe to make without audio: a missing file or a blocked context is silently skipped.
const URLS: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/audio/*.mp3', { eager: true, query: '?url', import: 'default' })).map(([path, url]) => [
    path.split('/').pop()!.replace('.mp3', ''),
    url as string,
  ]),
);

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const cache = new Map<string, Promise<AudioBuffer>>();
let bed: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
const KEY = 'pw-muted';
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
  }
  return ctx;
}

function load(name: string) {
  const url = URLS[name];
  if (!url) return Promise.reject(new Error(`no sound ${name}`));
  if (!cache.has(name)) cache.set(name, fetch(url).then((r) => r.arrayBuffer()).then((b) => audio().decodeAudioData(b)));
  return cache.get(name)!;
}

export const sound = {
  get muted() {
    return muted;
  },
  toggle() {
    muted = !muted;
    try {
      localStorage.setItem(KEY, muted ? '1' : '0');
    } catch {
      /* not saved */
    }
    if (ctx && master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
    return muted;
  },
  /** Call from a user gesture: browsers only start audio after one. */
  unlock() {
    try {
      const c = audio();
      if (c.state !== 'running') void c.resume();
    } catch {
      /* no audio */
    }
  },
  async play(name: string, volume = 0.8) {
    try {
      const c = audio();
      const buf = await load(name);
      const src = c.createBufferSource();
      const g = c.createGain();
      g.gain.value = volume;
      src.buffer = buf;
      src.connect(g).connect(master!);
      src.start();
    } catch {
      /* skipped */
    }
  },
  async ambience(name: string, volume = 0.22) {
    if (bed) return;
    try {
      const c = audio();
      const buf = await load(name);
      if (bed) return;
      const src = c.createBufferSource();
      const g = c.createGain();
      src.buffer = buf;
      src.loop = true;
      g.gain.value = 0;
      g.gain.setTargetAtTime(volume, c.currentTime, 1.2);
      src.connect(g).connect(master!);
      src.start();
      bed = { src, gain: g };
    } catch {
      /* skipped */
    }
  },
  /** The shared context and output, for sounds built in code (the bell in the voice note). */
  graph() {
    const c = audio();
    return { ctx: c, out: master! };
  },
  stop() {
    try {
      bed?.src.stop();
    } catch {
      /* already stopped */
    }
    bed = null;
  },
};
