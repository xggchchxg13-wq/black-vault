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
// Layers rendered in Blender (design/out-of-range/photo-render): same frame, so they stack exactly.
const LAYERS = import.meta.glob<string>('../assets/photo/*', { eager: true, query: '?url', import: 'default' });
const layer = (name: string) => LAYERS[`../assets/photo/${name}`];

/** A snapshot from Nour's feed, composed from what is in it. */
export function Photo({ scene, mono = false, label }: { scene: Scene; mono?: boolean; label: string }) {
  return (
    <svg viewBox={mono ? '12 14 296 200' : '0 0 320 220'} className={`or-photo${mono ? ' is-mono' : ''}`} role="img" aria-label={label}>
      <image href={layer(`bg${scene.ridge}.jpg`)} width="320" height="220" />
      {scene.cairn && <image href={layer('cairn.webp')} width="320" height="220" />}
      <image href={layer(`nour-${scene.scarf}-${scene.hand}.webp`)} width="320" height="220" />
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
  const { busy, note, submit } = useAnswer(send);
  const S = 50; // px per 100 m
  const px = (m: number) => 40 + (m / 100) * S;
  const py = (m: number) => 10 + (10 - m / 100) * S;
  const done = e !== '' && n !== '';
  const sum = ev.e + Number(e) + ev.n + Number(n);
  const passes = done && sum % 10 === ev.chk;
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
          {ev.cliffs[0] && <text x={px(ev.cliffs[0][0]![0])} y={py(ev.cliffs[0][0]![1]) + 20} className="or-cliff-label">جروف</text>}
          {/* what is chosen so far: a line for one digit, a marker once both are in */}
          {e !== '' && <line x1={px(Number(e) * 100)} y1={py(0)} x2={px(Number(e) * 100)} y2={py(1000)} className="or-guide" />}
          {n !== '' && <line x1={px(0)} y1={py(Number(n) * 100)} x2={px(1000)} y2={py(Number(n) * 100)} className="or-guide" />}
          {Array.from({ length: 10 }, (_, u) =>
            Array.from({ length: 10 }, (_, v) => (
              <circle key={`${u}${v}`} cx={px(u * 100)} cy={py(v * 100)} r={12} className="or-pin-hit" onClick={() => { setE(String(u)); setN(String(v)); }}>
                <title>{`${ev.e}${u} ${ev.n}${v}`}</title>
              </circle>
            )),
          )}
          {done && <circle cx={px(Number(e) * 100)} cy={py(Number(n) * 100)} r={9} className="or-pin" />}
        </svg>
        <p className="or-small">دوسوا على أي تقاطع، والأرقام هتتكتب لوحدها. تحت: شرق. على الجنب: شمال. الخط الأزرق: الوادي.</p>
      </section>
      <aside className="or-side">
        <section className="or-panel" aria-label="رسالة سالم">
          <p className="or-label">جهاز عيد · رسالة بالقمر الصناعي</p>
          <p className="or-sms" dir="ltr">{ev.raw.replace(/_/g, '?')}</p>
          <p className="or-small">يعني: «رِجل سالم مكسورة. نور معايا. في كهف جنب الوادي.»</p>
          <p className="or-small">مكان الكهف هو <span dir="ltr">POS</span>، وفيه رقمين وقعوا. لاقوهم بشرطين:</p>
          <ol className="or-steps">
            <li>
              <strong>مجموع الأربع أرقام لازم آخره {arDigits(ev.chk)}</strong>
              <span className={`or-sum${passes ? ' is-ok' : ''}`} dir="ltr" aria-live="polite">
                {ev.e} + {e === '' ? '?' : e} + {ev.n} + {n === '' ? '?' : n} = {done ? sum : '?'} {done ? (passes ? '✓' : '✗') : ''}
              </span>
            </li>
            <li>
              <strong>النقطة لازم تقع على الوادي</strong>
              <span className="or-small">بصّوا على الدبوس البرتقالي في الخريطة.</span>
            </li>
          </ol>
        </section>
        <Answer
          busy={busy}
          ready={done}
          note={note}
          wrong={wrong}
          device="messenger"
          label={done ? `الكهف عند ${ev.e}${e} ${ev.n}${n}` : 'كمّلوا الرقمين'}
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
