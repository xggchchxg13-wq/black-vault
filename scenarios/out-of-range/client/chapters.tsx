import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { ActionOutcome } from '@bv/engine';
import { arDigits } from '@bv/engine';
import type { Evidence, RangeAction, Scene } from '../shared.ts';
import { sound } from './sound.ts';

export type Send = (a: RangeAction) => Promise<ActionOutcome | null>;

/** Sends one answer and keeps the reply on screen. */
function useAnswer(send: Send) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function submit(a: RangeAction) {
    if (busy) return;
    setBusy(true);
    setNote(null);
    sound.unlock();
    const out = await send(a);
    setBusy(false);
    if (out && !out.correct) {
      void sound.play('wrong', 0.6);
      setNote(out.note ?? 'لأ.');
    }
  }
  return { busy, note, submit };
}

function Answer({ children, busy, ready, note, wrong, device, onSubmit, label, warn = true }: {
  children?: ReactNode;
  busy: boolean;
  ready: boolean;
  note: string | null;
  wrong: number;
  device: string;
  onSubmit: () => void;
  label: string;
  warn?: boolean;
}) {
  return (
    <form
      className="or-answer"
      data-device={device}
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !busy) onSubmit();
      }}
    >
      {children}
      <button type="submit" className="or-btn or-btn-go" disabled={!ready || busy}>
        {busy ? 'بنتأكد…' : label}
      </button>
      <p className="or-note" role="status" aria-live="polite">
        {note}
        {warn && wrong >= 1 && <span className="or-warn">الغلطة الجاية هتقفل الأداة دي شوية.</span>}
      </p>
    </form>
  );
}

const fmtDate = (d: string) => arDigits(d.split('-').reverse().join('/'));

// ───────── 1 · the ransom photo ─────────
const RIDGES = [
  'M0 122 L58 74 L104 104 L168 48 L226 98 L320 80 L320 220 L0 220 Z',
  'M0 112 L84 98 L146 38 L204 96 L320 106 L320 220 L0 220 Z',
  'M0 102 L48 62 L90 86 L130 54 L178 90 L238 44 L320 96 L320 220 L0 220 Z',
  'M0 120 L72 118 L92 62 L228 62 L248 118 L320 120 L320 220 L0 220 Z',
];

/** A snapshot from Nour's feed, drawn from what is in it. */
export function Photo({ scene, mono = false, label }: { scene: Scene; mono?: boolean; label: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox={mono ? '12 14 296 200' : '0 0 320 220'} className={`or-photo${mono ? ' is-mono' : ''}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--or-photo-sky)" />
          <stop offset="1" stopColor="var(--or-photo-sky-2)" />
        </linearGradient>
        <pattern id={`${id}st`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="8" height="8" fill="var(--or-scarf)" />
          <rect width="4" height="8" fill="var(--or-scarf-2)" />
        </pattern>
        <pattern id={`${id}dt`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="var(--or-scarf)" />
          <circle cx="4" cy="4" r="2.1" fill="var(--or-scarf-2)" />
        </pattern>
      </defs>
      <rect width="320" height="220" fill={`url(#${id}s)`} />
      <path d={RIDGES[scene.ridge]} fill="var(--or-rock-2)" />
      <path d="M0 168 Q80 150 160 160 T320 156 L320 220 L0 220 Z" fill="var(--or-rock-1)" />
      {scene.cairn && (
        <g fill="var(--or-rock-3)" stroke="var(--or-rock-2)" strokeWidth="1" transform="translate(262 172) scale(1.45) translate(-256 -172)">
          <ellipse cx="256" cy="166" rx="20" ry="7" />
          <ellipse cx="255" cy="156" rx="15" ry="6" />
          <ellipse cx="257" cy="147" rx="11" ry="5" />
          <ellipse cx="256" cy="139" rx="7" ry="4" />
        </g>
      )}
      {/* Nour, large in the frame so her scarf and hand read in a thumbnail */}
      <g transform="translate(128 262) scale(1.5) translate(-150 -222)">
      <path d="M128 220 L132 150 Q150 136 168 150 L172 220 Z" fill="var(--or-cloth)" />
      <circle cx="150" cy="120" r="15" fill="var(--or-skin)" />
      <path d="M134 116 Q150 96 166 116 Q166 104 150 101 Q134 104 134 116 Z" fill="var(--or-rock-2)" />
      <path
        d="M133 134 Q150 146 167 134 L169 146 Q150 158 131 146 Z M160 144 L166 178 L156 176 Z"
        fill={scene.scarf === 'plain' ? 'var(--or-scarf)' : `url(#${id}${scene.scarf === 'stripes' ? 'st' : 'dt'})`}
      />
      <path d="M166 152 L190 130 L196 136 L172 160 Z" fill="var(--or-cloth)" />
      <circle cx="194" cy="128" r="5" fill="var(--or-skin)" />
      {scene.hand === 'rock' && <path d="M186 112 L200 106 L210 116 L204 126 L190 124 Z" fill="var(--or-rock-3)" stroke="var(--or-rock-2)" />}
      {scene.hand === 'hammer' && (
        <g transform="rotate(-20 194 128)">
          <rect x="192" y="96" width="4.5" height="36" rx="1.5" fill="var(--or-rock-2)" />
          <path d="M181 92 L207 90 L212 96 L207 100 L184 101 Z" fill="var(--or-steel)" />
        </g>
      )}
      </g>
    </svg>
  );
}

export function Ransom({ ev, send, wrong }: { ev: NonNullable<Evidence['ransom']>; send: Send; wrong: number }) {
  const [post, setPost] = useState('');
  const { busy, note, submit } = useAnswer(send);
  return (
    <div className="or-grid or-grid-ransom">
      <section className="or-panel or-ransom" aria-label="بوست الفدية" data-device="phone">
        <p className="or-label">موبايل منى · إنستجرام</p>
        <p className="or-handle" dir="ltr">{ev.handle}</p>
        <Photo scene={ev.scene} mono label="صورة الفدية، أبيض وإسود ومقصوصة" />
        <p className="or-ransom-text">{ev.text}</p>
        <p className="or-small" dir="ltr">{ev.posted}</p>
      </section>
      <section className="or-panel" aria-label="أرشيف نور">
        <p className="or-label">أرشيف نور (@nour.rocks)</p>
        <div className="or-archive" role="radiogroup" aria-label="البوستات">
          {ev.archive.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={post === p.id}
              className="or-post"
              onClick={() => setPost(p.id)}
            >
              <Photo scene={p.scene} label={`بوست يوم ${fmtDate(p.date)}`} />
              <span className="or-post-date">{fmtDate(p.date)}</span>
              <span className="or-post-cap">{p.caption}</span>
            </button>
          ))}
        </div>
        <Answer
          busy={busy}
          ready={!!post}
          note={note}
          wrong={wrong}
          device="phone"
          label={post ? `الصورة الأصلية يوم ${fmtDate(ev.archive.find((p) => p.id === post)!.date)}` : 'اختاروا البوست الأصلي'}
          onSubmit={() => submit({ type: 'ransom', post })}
        />
      </section>
    </div>
  );
}

// ───────── 2 · the towers ─────────
const COLS = 'ABCDEFGHIJ';
const KM = 50;
const mx = (x: number) => 34 + x * KM;
const my = (y: number) => 14 + (10 - y) * KM;

export function Towers({ ev, send, wrong }: { ev: NonNullable<Evidence['towers']>; send: Send; wrong: number }) {
  const clip = useId().replace(/:/g, '');
  const [radius, setRadius] = useState<Record<string, string>>({});
  const [cell, setCell] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const km = (v: string | undefined) => Number((v ?? '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(',', '.'));
  return (
    <div className="or-grid or-grid-map">
      <section className="or-panel or-mapwrap" aria-label="خريطة البحث" data-device="map">
        <svg viewBox="0 0 560 560" className="or-map" role="img" aria-label="خريطة ١٠ في ١٠ كيلو بمربعات كيلو في كيلو، عليها ٣ أبراج والدير">
          <clipPath id={clip}>
            <rect x={mx(0)} y={my(10)} width={10 * KM} height={10 * KM} />
          </clipPath>
          <rect x={mx(0)} y={my(10)} width={10 * KM} height={10 * KM} fill="var(--or-map)" />
          {Array.from({ length: 10 }, (_, cx) =>
            Array.from({ length: 10 }, (_, cy) => {
              const name = `${COLS[cx]}${cy + 1}`;
              return (
                <rect
                  key={name}
                  x={mx(cx)}
                  y={my(cy + 1)}
                  width={KM}
                  height={KM}
                  className={`or-cell${cell === name ? ' is-picked' : ''}`}
                  onClick={() => setCell(name)}
                >
                  <title>{name}</title>
                </rect>
              );
            }),
          )}
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i} className="or-gridline">
              <line x1={mx(i)} y1={my(0)} x2={mx(i)} y2={my(10)} />
              <line x1={mx(0)} y1={my(i)} x2={mx(10)} y2={my(i)} />
            </g>
          ))}
          {Array.from({ length: 10 }, (_, i) => (
            <g key={`l${i}`} className="or-axis">
              <text x={mx(i + 0.5)} y={my(0) + 18} textAnchor="middle">{COLS[i]}</text>
              <text x={mx(0) - 10} y={my(i + 0.5) + 4} textAnchor="end">{i + 1}</text>
            </g>
          ))}
          <g clipPath={`url(#${clip})`}>
            {ev.towers.map((t) => {
              const r = km(radius[t.id]);
              return Number.isFinite(r) && r > 0 && r < 20 ? <circle key={`r${t.id}`} cx={mx(t.x)} cy={my(t.y)} r={r * KM} className="or-ring" /> : null;
            })}
          </g>
          <g className="or-monastery">
            <rect x={mx(ev.monastery[0]) - 7} y={my(ev.monastery[1]) - 7} width="14" height="14" />
            <text x={mx(ev.monastery[0]) + 12} y={my(ev.monastery[1]) + 4}>الدير</text>
          </g>
          {ev.towers.map((t) => (
            <g key={t.id} className="or-tower">
              <path d={`M${mx(t.x)} ${my(t.y) - 12} L${mx(t.x) + 8} ${my(t.y) + 6} L${mx(t.x) - 8} ${my(t.y) + 6} Z`} />
              <text x={mx(t.x)} y={my(t.y) + 22} textAnchor="middle">{t.id}</text>
            </g>
          ))}
          {cell && <text x={mx(10)} y={my(10) - 2} textAnchor="end" className="or-map-pick">{cell}</text>}
        </svg>
        <p className="or-small">المربع ١ كيلو في ١ كيلو. دوسوا على مربع لاختياره.</p>
      </section>
      <aside className="or-side">
        <section className="or-panel" aria-label="سجل الشبكة">
          <p className="or-label">شركة المحمول · آخر اتصال، ١٧:٠٠</p>
          <table className="or-table">
            <thead>
              <tr>
                <th>البرج</th>
                <th>TA</th>
                <th>ارسموا حلقة (كم)</th>
              </tr>
            </thead>
            <tbody>
              {ev.towers.map((t) => (
                <tr key={t.id}>
                  <td>
                    <strong>{t.id}</strong> {t.name}
                  </td>
                  <td className="or-num">{arDigits(t.ta)}</td>
                  <td>
                    <input
                      className="or-input or-input-sm"
                      inputMode="decimal"
                      dir="ltr"
                      aria-label={`نص قطر حلقة ${t.id} بالكيلو`}
                      value={radius[t.id] ?? ''}
                      onChange={(e) => setRadius((r) => ({ ...r, [t.id]: e.target.value.slice(0, 6) }))}
                      placeholder="0.00"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="or-small">
            TA (Timing Advance) = قد إيه الإشارة اتأخرت. كل وحدة = {arDigits(ev.taMetres)} متر من البرج، بدقة نص وحدة.
          </p>
        </section>
        <Answer busy={busy} ready={!!cell} note={note} wrong={wrong} device="map" label={cell ? `آخر إشارة في ${cell}` : 'اختاروا مربع'} onSubmit={() => submit({ type: 'tower', cell })} />
      </aside>
    </div>
  );
}

// ───────── 3 · the bell ─────────
function playRecording(ev: NonNullable<Evidence['bell']>, onTick: (t: number) => void) {
  sound.unlock();
  const { ctx, out } = sound.graph();
  const t0 = ctx.currentTime + 0.1;
  const len = ev.length;
  // Wind: filtered noise for the whole note.
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 500;
  const wg = ctx.createGain();
  wg.gain.value = 0.12;
  wind.connect(lp).connect(wg).connect(out);
  wind.start(t0);
  // Voice: a muffled murmur where Nour speaks.
  for (const v of ev.events.filter((e) => e.kind === 'voice')) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 3;
    const g = ctx.createGain();
    g.gain.value = 0;
    for (let k = 0; k < 3.2; k += 0.18) g.gain.setValueAtTime(0.18 + 0.25 * Math.abs(Math.sin(k * 7)), t0 + v.at + k);
    g.gain.setValueAtTime(0, t0 + v.at + 3.2);
    src.connect(bp).connect(g).connect(out);
    src.start(t0, v.at, 3.4);
  }
  // The bell and its echo: inharmonic partials, struck once.
  const strike = (at: number, level: number, decay: number) => {
    for (const [ratio, amp] of [[1, 1], [2.0, 0.5], [2.4, 0.4], [3.0, 0.25], [4.2, 0.18]] as const) {
      const o = ctx.createOscillator();
      o.frequency.value = 311 * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0 + at);
      g.gain.linearRampToValueAtTime(level * amp * 0.3, t0 + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + decay);
      o.connect(g).connect(out);
      o.start(t0 + at);
      o.stop(t0 + at + decay + 0.1);
    }
  };
  for (const e of ev.events) {
    if (e.kind === 'bell') strike(e.at, 1, 3.2);
    if (e.kind === 'echo') strike(e.at, 0.35, 2.4);
  }
  let raf = 0;
  const tick = () => {
    const t = ctx.currentTime - t0;
    onTick(Math.max(0, Math.min(len, t)));
    if (t < len) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    try {
      wind.stop();
    } catch {
      /* done */
    }
  };
}

export function Bell({ ev, send, wrong }: { ev: NonNullable<Evidence['bell']>; send: Send; wrong: number }) {
  const [metres, setMetres] = useState('');
  const [mark, setMark] = useState<number | null>(null);
  const [head, setHead] = useState<number | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const { busy, note, submit } = useAnswer(send);
  useEffect(() => () => stopRef.current?.(), []);
  const W = 1000, H = 180, L = 30, R = 970;
  const tx = (t: number) => L + (t / ev.length) * (R - L);
  const start = `17:00:${String(Math.floor(ev.startOffset)).padStart(2, '0')}.${Math.round((ev.startOffset % 1) * 10)}`;
  const m = Number(metres.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
  return (
    <div className="or-grid or-grid-wide">
      <section className="or-panel" aria-label="الرسالة الصوتية" data-device="recorder">
        <div className="or-row">
          <p className="or-label">واتساب · رسالة صوتية من نور · بدأ التسجيل <span dir="ltr" className="or-num">{start}</span></p>
          <button
            type="button"
            className="or-btn"
            onClick={() => {
              stopRef.current?.();
              stopRef.current = playRecording(ev, setHead);
            }}
          >
            ▶ شغّلوا الرسالة
          </button>
        </div>
        <div className="or-scroll" tabIndex={0} aria-label="الصورة بتتسحب يمين وشمال على الموبايل">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="or-wave"
          role="img"
          aria-label="شكل الموجة: دوسوا على أي مكان لتعليم الوقت"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - box.left) / box.width) * W;
            const t = ((x - L) / (R - L)) * ev.length;
            if (t >= 0 && t <= ev.length) setMark(Math.round(t * 20) / 20);
          }}
        >
          {ev.env.map((v, i) => {
            const x = tx(i / 20);
            const h = v * 58;
            return <rect key={i} x={x} y={75 - h} width={Math.max(1, (R - L) / ev.env.length - 0.6)} height={h * 2 + 1} className="or-bar" />;
          })}
          {Array.from({ length: Math.floor(ev.length * 10) + 1 }, (_, i) => {
            const t = i / 10;
            const major = i % 10 === 0, half = i % 5 === 0;
            return (
              <g key={i}>
                <line x1={tx(t)} x2={tx(t)} y1={142} y2={major ? 156 : half ? 151 : 147} className="or-tick" />
                {major && <text x={tx(t)} y={177} textAnchor="middle" className="or-tick-label">{arDigits(t)}</text>}
              </g>
            );
          })}
          {mark != null && (
            <g className="or-mark">
              <line x1={tx(mark)} x2={tx(mark)} y1={6} y2={142} />
              <text x={tx(mark) + 6} y={26} textAnchor="end" style={{ direction: 'rtl' }}>{arDigits(mark.toFixed(2))} ث</text>
            </g>
          )}
          {head != null && <line x1={tx(head)} x2={tx(head)} y1={6} y2={142} className="or-head" />}
        </svg>
        </div>
        <p className="or-small">الأرقام تحت الموجة بالثواني من أول التسجيل. الشَرط الصغيرة كل ٠٫١ ثانية. دوسوا على الموجة تعلّموا وقت.</p>
        <ol className="or-transcript">
          {ev.transcript.map((l) => (
            <li key={l.at}>
              <span className="or-num">{arDigits(l.at.toFixed(1))} ث</span> {l.text}
            </li>
          ))}
        </ol>
      </section>
      <aside className="or-side">
        <section className="or-panel" aria-label="معلومات">
          <p className="or-label">من كراسة الرائد هشام</p>
          <ul className="or-facts">
            <li>جرس دير سانت كاترين بيضرب ضربة واحدة <strong>٥:٠٠:٠٠ بالظبط</strong> كل يوم.</li>
            <li>الصوت بيمشي <strong>٣٤٣ متر في الثانية</strong> في هوا الليل ده.</li>
            <li>ساعة التليفونات مظبوطة على الشبكة لحد عُشر الثانية.</li>
          </ul>
        </section>
        <Answer
          busy={busy}
          ready={m > 0}
          note={note}
          wrong={wrong}
          device="recorder"
          label={m > 0 ? `نور كانت على بعد ${arDigits(m)} متر من الدير` : 'اكتبوا المسافة'}
          onSubmit={() => submit({ type: 'bell', metres: m })}
        >
          <label className="or-field">
            <span>المسافة من الدير (متر)</span>
            <input className="or-input" inputMode="numeric" dir="ltr" value={metres} onChange={(e) => setMetres(e.target.value.slice(0, 6))} autoComplete="off" />
          </label>
        </Answer>
      </aside>
    </div>
  );
}

// ───────── 4 · Salem's message ─────────
export function Sms({ ev, send, wrong }: { ev: NonNullable<Evidence['sms']>; send: Send; wrong: number }) {
  const [e, setE] = useState('');
  const [n, setN] = useState('');
  const [pins, setPins] = useState<string[]>([]);
  const { busy, note, submit } = useAnswer(send);
  const S = 50; // px per 100 m
  const px = (m: number) => 40 + (m / 100) * S;
  const py = (m: number) => 10 + (10 - m / 100) * S;
  const togglePin = (u: number, v: number) => setPins((p) => (p.includes(`${u}${v}`) ? p.filter((x) => x !== `${u}${v}`) : [...p, `${u}${v}`]));
  return (
    <div className="or-grid or-grid-map">
      <section className="or-panel or-mapwrap" aria-label={`مربع ${ev.e}${ev.n} مكبّر`} data-device="messenger">
        <svg viewBox="0 0 560 560" className="or-map" role="img" aria-label="المربع مكبّر بشبكة ١٠٠ متر، وعليه الوادي والجروف">
          <rect x={px(0)} y={py(1000)} width={10 * S} height={10 * S} fill="var(--or-map)" />
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i} className="or-gridline">
              <line x1={px(i * 100)} y1={py(0)} x2={px(i * 100)} y2={py(1000)} />
              <line x1={px(0)} y1={py(i * 100)} x2={px(1000)} y2={py(i * 100)} />
            </g>
          ))}
          {Array.from({ length: 10 }, (_, i) => (
            <g key={`l${i}`} className="or-axis">
              <text x={px(i * 100)} y={py(0) + 18} textAnchor="middle">{`${ev.e}${i}`}</text>
              <text x={px(0) - 8} y={py(i * 100) + 4} textAnchor="end">{`${ev.n}${i}`}</text>
            </g>
          ))}
          <polyline points={ev.wadi.map(([x, y]) => `${px(x)},${py(y)}`).join(' ')} className="or-wadi" />
          <text x={px(ev.wadi[1]![0])} y={py(ev.wadi[1]![1]) - 10} className="or-wadi-label">الوادي</text>
          {ev.cliffs.map((c, i) => (
            <polyline key={i} points={c.map(([x, y]) => `${px(x)},${py(y)}`).join(' ')} className="or-cliff" />
          ))}
          {Array.from({ length: 10 }, (_, u) =>
            Array.from({ length: 10 }, (_, v) => (
              <circle
                key={`${u}${v}`}
                cx={px(u * 100)}
                cy={py(v * 100)}
                r={pins.includes(`${u}${v}`) ? 7 : 9}
                className={pins.includes(`${u}${v}`) ? 'or-pin' : 'or-pin-hit'}
                onClick={() => togglePin(u, v)}
              >
                <title>{`${ev.e}${u} ${ev.n}${v}`}</title>
              </circle>
            )),
          )}
        </svg>
        <p className="or-small">كل خط = ١٠٠ متر. الرقم اللي تحت شرق، اللي على الجنب شمال. الخط الأزرق = الوادي، والنُقط البيضا = جروف. دوسوا على أي تقاطع تحطّوا دبوس.</p>
      </section>
      <aside className="or-side">
        <section className="or-panel" aria-label="رسالة سالم">
          <p className="or-label">جهاز عيد · رسالة بالقمر الصناعي</p>
          <p className="or-sms" dir="ltr">{ev.raw.replace(/_/g, '?')}</p>
          <p className="or-small">
            عيد: «POS = المربع، أول رقم شرق وتاني رقم شمال، وكل واحد بعده رقم المية متر. CHK = آخر رقم في مجموع الأربع أرقام.»
          </p>
          {pins.length > 0 && (
            <p className="or-small" dir="ltr">
              {pins.map((p) => `${ev.e}${p[0]} ${ev.n}${p[1]}`).join(' · ')}
            </p>
          )}
        </section>
        <Answer
          busy={busy}
          ready={e !== '' && n !== ''}
          note={note}
          wrong={wrong}
          device="messenger"
          label={e !== '' && n !== '' ? `الكهف عند ${ev.e}${e} ${ev.n}${n}` : 'كمّلوا الرقمين'}
          onSubmit={() => submit({ type: 'sms', e: Number(e), n: Number(n) })}
        >
          <div className="or-fields" dir="ltr">
            <label className="or-field">
              <span>شرق {ev.e}؟</span>
              <select className="or-input" value={e} onChange={(x) => setE(x.target.value)}>
                <option value="">–</option>
                {Array.from({ length: 10 }, (_, i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </label>
            <label className="or-field">
              <span>شمال {ev.n}؟</span>
              <select className="or-input" value={n} onChange={(x) => setN(x.target.value)}>
                <option value="">–</option>
                {Array.from({ length: 10 }, (_, i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </label>
          </div>
        </Answer>
      </aside>
    </div>
  );
}

// ───────── 5 · the sky ─────────
export function SkyPhoto({ ev, send, wrong }: { ev: NonNullable<Evidence['sky']>; send: Send; wrong: number }) {
  const [star, setStar] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const id = useId().replace(/:/g, '');
  const rad = (mag: number) => Math.max(0.9, 4.2 - mag * 0.85);
  return (
    <div className="or-grid or-grid-wide">
      <section className="or-panel" aria-label="صورة السما" data-device="gallery">
        <p className="or-label">ستوري نور · ٢٢:١٠ · «من بُق الكهف. السما هنا مش طبيعية»</p>
        <div className="or-scroll" tabIndex={0} aria-label="الصورة بتتسحب يمين وشمال على الموبايل">
        <svg viewBox="0 0 1000 600" className="or-sky" role="img" aria-label="صورة ليل: نجوم فوق خط جبل">
          <defs>
            <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--or-sky-1)" />
              <stop offset="1" stopColor="var(--or-sky-2)" />
            </linearGradient>
          </defs>
          <rect width="1000" height="600" fill={`url(#${id}sky)`} />
          {ev.stars.filter((s) => !s.pick).map((s) => (
            <circle key={s.id} cx={s.x} cy={s.y} r={rad(s.mag)} className="or-star is-faint" />
          ))}
          {ev.plough.map(([x, y], i) => (
            <circle key={`p${i}`} cx={x} cy={y} r={rad(2.0)} className="or-star" />
          ))}
          {ev.stars.filter((s) => s.pick).map((s) => (
            <g
              key={s.id}
              role="radio"
              aria-checked={star === s.id}
              aria-label="نجمة لامعة"
              tabIndex={0}
              className={`or-star-pick${star === s.id ? ' is-picked' : ''}`}
              onClick={() => setStar(s.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setStar(s.id);
                }
              }}
            >
              <circle cx={s.x} cy={s.y} r="16" className="or-star-hit" />
              <circle cx={s.x} cy={s.y} r={rad(s.mag)} className="or-star" />
              {star === s.id && <circle cx={s.x} cy={s.y} r="11" className="or-star-ring" />}
            </g>
          ))}
          <polygon points={`0,600 ${ev.ridge.map(([x, y]) => `${x},${y}`).join(' ')} 1000,600`} fill="var(--or-ridge)" />
        </svg>
        </div>
        <p className="or-small">النجوم اللامعة بس هي اللي تتختار. دوسوا على النجمة اللي إنتو شايفين إنها النجم القطبي.</p>
      </section>
      <aside className="or-side">
        <section className="or-panel" aria-label="ملاحظة">
          <p className="or-label">سالم كان بيقول لنور</p>
          <p className="or-quote">«المغرفة ليها يد وطاسة. آخر نجمتين في الطاسة، من بره، بيشاوروا على نجمة الشمال. امشي في خطهم خمس مرات قد اللي بينهم.»</p>
        </section>
        <Answer busy={busy} ready={!!star} note={note} wrong={wrong} device="gallery" label={star ? 'دي النجم القطبي' : 'اختاروا نجمة'} onSubmit={() => submit({ type: 'sky', star })} />
      </aside>
    </div>
  );
}

// ───────── 6 · the dispatch ─────────
export function Dispatch({ ev, send, wrong, misdispatch, max }: { ev: NonNullable<Evidence['landing']>; send: Send; wrong: number; misdispatch: number; max: number }) {
  const [zone, setZone] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const X0 = -1150, Y1 = 700; // map extent in metres
  const sx = (x: number) => x - X0;
  const sy = (y: number) => Y1 - y;
  const pts = (l: [number, number][]) => l.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ');
  return (
    <div className="or-grid or-grid-map">
      <section className="or-panel or-mapwrap" aria-label="خريطة النزول" data-device="radio">
        <div className="or-scroll" tabIndex={0} aria-label="الصورة بتتسحب يمين وشمال على الموبايل">
        <svg viewBox="0 0 2300 1400" className="or-map or-map-wide" role="img" aria-label="خريطة كنتور حوالين الكهف، فيها خط الجبل وأربع أماكن نزول">
          <rect width="2300" height="1400" fill="var(--or-map)" />
          {ev.contours.map((c, i) => (
            <polyline key={i} points={pts(c)} className="or-contour" />
          ))}
          <polyline points={pts(ev.ridge)} className="or-ridge" />
          <text x={sx(ev.ridge[1]![0])} y={sy(ev.ridge[1]![1]) + 46} className="or-ridge-label">خط الجبل</text>
          {ev.zones.map((z) => (
            <g
              key={z.id}
              role="radio"
              aria-checked={zone === z.id}
              aria-label={`مكان النزول ${z.id}`}
              tabIndex={0}
              className={`or-zone${zone === z.id ? ' is-picked' : ''}`}
              onClick={() => setZone(z.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setZone(z.id);
                }
              }}
            >
              <circle cx={sx(z.x)} cy={sy(z.y)} r="40" />
              <text x={sx(z.x)} y={sy(z.y) - 54} textAnchor="middle">{z.id}</text>
            </g>
          ))}
          <g className="or-cave">
            <circle cx={sx(0)} cy={sy(0)} r="16" />
            <text x={sx(0) + 26} y={sy(0) + 10}>الكهف</text>
          </g>
          <g className="or-scale" transform="translate(80 1330)">
            <line x1="0" y1="0" x2="500" y2="0" />
            <line x1="0" y1="-14" x2="0" y2="14" />
            <line x1="100" y1="-8" x2="100" y2="8" />
            <line x1="500" y1="-14" x2="500" y2="14" />
            <text x="0" y="-24" textAnchor="middle">٠</text>
            <text x="100" y="-24" textAnchor="middle">١٠٠</text>
            <text x="500" y="-24" textAnchor="middle">٥٠٠ متر</text>
          </g>
          <g className="or-north" transform="translate(2200 120)">
            <path d="M0 -60 L22 10 L0 -6 L-22 10 Z" />
            <text y="50" textAnchor="middle">ش</text>
          </g>
        </svg>
        </div>
      </section>
      <aside className="or-side">
        <section className="or-panel" aria-label="كارت الطيار">
          <p className="or-label">كارت الطيار · نقطة نزول بنقّالة</p>
          <ol className="or-facts">
            <li>الدايرة (نص قطرها ٤٠ متر) مايعدّيش جواها ولا خط كنتور: الأرض لازم تبقى مستوية.</li>
            <li>في نفس ناحية بُق الكهف من خط الجبل. محدش هيطلع بنقّالة فوق الجبل.</li>
            <li>٦٠٠ متر بحد أقصى من الكهف، خط مستقيم.</li>
          </ol>
          <p className="or-small">الخطوط الرفيعة = كنتور كل ١٠ متر ارتفاع.</p>
        </section>
        <section className="or-panel or-radio" aria-label="الطلعات">
          <p className="or-label">الوقود</p>
          <p className="or-fuel" aria-label={`فاضل ${max - misdispatch} محاولات`}>
            {Array.from({ length: max }, (_, i) => (
              <span key={i} className={i < max - misdispatch ? 'is-full' : ''} />
            ))}
          </p>
          <p className="or-small">كل طلعة غلط بتاخد ٣ دقايق من وقتكم. التالتة بترجّع الطيارة.</p>
        </section>
        <Answer
          busy={busy}
          ready={!!zone}
          note={note}
          wrong={wrong}
          warn={false}
          device="radio"
          label={zone ? `ابعتوا الطيارة لـ ${zone}` : 'اختاروا مكان النزول'}
          onSubmit={() => submit({ type: 'dispatch', zone })}
        />
      </aside>
    </div>
  );
}
