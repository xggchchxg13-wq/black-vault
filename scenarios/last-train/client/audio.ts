// @ts-nocheck: ported from the prototype as plain JavaScript.
// Sound for the train case: voice lines, effects, and the muffled stethoscope.
const URLS = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/audio/*.mp3', { eager: true, query: '?url', import: 'default' }))
    .map(([path, url]) => [path.split('/').pop().replace('.mp3', ''), url]),
);
const ctx = new (window.AudioContext || window.webkitAudioContext)();
const master = ctx.createGain(); master.connect(ctx.destination);
const cache = {};
const live = new Set();
const track = src => { live.add(src); src.addEventListener('ended', () => live.delete(src)); return src; };
// Background beds (train loop, station) sit low and dip further while a voice line plays.
const beds = new Set(); let talking = 0;
const duck = d => { talking = Math.max(0, talking + d); beds.forEach(b => b.gain.setTargetAtTime(talking ? b.vol * .35 : b.vol, ctx.currentTime, .25)); };
const load = name => cache[name] ||= fetch(URLS[name]).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
let muted = localStorage.getItem('train-muted') === '1';
master.gain.value = muted ? 0 : 1;

export const sound = {
  /** Stop every sound: used when the game screen closes. */
  stopAll() { for (const s of live) { try { s.onended = null; s.stop(); } catch {} } live.clear(); beds.clear(); talking = 0; },
  get muted() { return muted; },
  get running() { return ctx.state === 'running'; },
  toggle() { muted = !muted; localStorage.setItem('train-muted', muted ? '1' : '0'); master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .05); return muted; },
  unlock() { if (ctx.state !== 'running') ctx.resume(); },
  preload(names) { names.forEach(load); },
  // Plays once; resolves when it ends (or right away if it fails to load).
  async play(name, vol = 1) {
    try {
      const buf = await load(name), src = track(ctx.createBufferSource()), g = ctx.createGain();
      g.gain.value = vol; src.buffer = buf; src.connect(g).connect(master); src.start();
      // Resolve on end, or after the clip length if the context is suspended, so the finale never stalls.
      return new Promise(res => { src.onended = res; setTimeout(res, buf.duration * 1000 + 400); });
    } catch { return; }
  },
  // Voice lines: full volume, with the background ducked underneath.
  async seq(names, gap = .35) {
    duck(1);
    try { for (const n of names) { await this.play(n); await new Promise(r => setTimeout(r, gap * 1000)); } }
    finally { duck(-1); }
  },
  // A background bed that plays once (station chatter); ducks like the loop.
  async bed(name, vol) {
    try {
      const buf = await load(name), src = track(ctx.createBufferSource()), g = ctx.createGain(), b = { gain: g.gain, vol };
      g.gain.value = talking ? vol * .35 : vol; src.buffer = buf; src.connect(g).connect(master); src.start();
      beds.add(b); src.onended = () => beds.delete(b);
    } catch { return; }
  },
  async loop(name, vol) {
    const buf = await load(name), src = track(ctx.createBufferSource()), g = ctx.createGain();
    const b = { gain: g.gain, vol }; beds.add(b);
    src.buffer = buf; src.loop = true; g.gain.value = talking ? vol * .35 : vol; src.connect(g).connect(master); src.start();
    return { gain: g.gain, stop: () => { beds.delete(b); src.stop(); } };
  },
  // Stethoscope: Adel and Salwa through the wall, on a loop. set(clarity 0..1, audible 0..1).
  async wall() {
    const [a, b] = await Promise.all([load('stetho_adel'), load('stetho_salwa')]);
    const lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 250; g.gain.value = 0; lp.connect(g).connect(master);
    let alive = true, src;
    const cycle = () => {
      if (!alive) return;
      const s1 = track(ctx.createBufferSource()), s2 = track(ctx.createBufferSource()), t = ctx.currentTime + .05;
      s1.buffer = a; s2.buffer = b; s1.connect(lp); s2.connect(lp);
      s1.start(t); s2.start(t + a.duration + .5); src = s2;
      s2.onended = () => setTimeout(cycle, 1600);
    };
    cycle();
    return {
      set(clar, audible) {
        lp.frequency.setTargetAtTime(220 + clar * clar * 9000, ctx.currentTime, .08);
        g.gain.setTargetAtTime(audible * (.25 + clar * .9), ctx.currentTime, .08);
      },
      stop() { alive = false; g.gain.setTargetAtTime(0, ctx.currentTime, .05); setTimeout(() => g.disconnect(), 400); },
    };
  },
};
