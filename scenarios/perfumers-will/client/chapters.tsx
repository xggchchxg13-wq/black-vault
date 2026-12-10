import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ActionOutcome } from '@bv/engine';
import { arDigits } from '@bv/engine';
import type { Chart, Evidence, WillAction } from '../shared.ts';
import { sound } from './sound.ts';

export type Send = (a: WillAction) => Promise<ActionOutcome | null>;

/** Sends one answer and keeps the reply on screen. */
function useAnswer(send: Send) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function submit(a: WillAction) {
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

function Answer({ children, busy, ready, note, wrong, device, onSubmit, label }: {
  children?: ReactNode;
  busy: boolean;
  ready: boolean;
  note: string | null;
  wrong: number;
  device: string;
  onSubmit: () => void;
  label: string;
}) {
  return (
    <form
      className="pw-answer"
      data-device={device}
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !busy) onSubmit();
      }}
    >
      {children}
      <button type="submit" className="pw-btn pw-btn-go" disabled={!ready || busy}>
        {busy ? 'بنتأكد…' : label}
      </button>
      <p className="pw-note" role="status" aria-live="polite">
        {note}
        {wrong >= 1 && <span className="pw-warn">الغلطة الجاية هتقفل الأداة دي شوية.</span>}
      </p>
    </form>
  );
}

function ChartCard({ chart, mark, onMark }: { chart: Chart; mark?: string | null; onMark?: (g: string) => void }) {
  const sorted = [...chart].sort((a, b) => a[1].localeCompare(b[1], 'ar'));
  return (
    <div className="pw-chart" aria-label="جدول حروف الخواجة">
      {sorted.map(([g, a]) => (
        <button
          key={g}
          type="button"
          className="pw-chart-cell"
          aria-pressed={mark === g}
          onClick={() => onMark?.(mark === g ? '' : g)}
        >
          <span className="pw-greek">{g}</span>
          <span>{a === 'ي' ? 'ي ى' : a === 'ه' ? 'ه ة' : a === 'ا' ? 'ا أ' : a}</span>
        </button>
      ))}
    </div>
  );
}

// ───────── 1 · the note ─────────
export function Note({ ev, send, wrong }: { ev: NonNullable<Evidence['note']>; send: Send; wrong: number }) {
  const [mark, setMark] = useState<string | null>(null);
  const [bottle, setBottle] = useState('');
  const { busy, note, submit } = useAnswer(send);
  return (
    <div className="pw-grid pw-grid-two">
      <section className="pw-paper pw-letter" aria-label="الورقة اللي في جيب الجاكتة">
        <p className="pw-doc-title">ورقة في جيب جاكتة الخواجة</p>
        <p className="pw-greek pw-greek-note" dir="ltr">
          {[...ev.greek].map((c, i) => (
            <span key={i} className={mark && c === mark ? 'is-marked' : undefined}>
              {c}
            </span>
          ))}
        </p>
        <p className="pw-small">دوسوا على حرف في الجدول يتعلّم في الورقة.</p>
        <ChartCard chart={ev.chart} mark={mark} onMark={setMark} />
        <p className="pw-small">الجدول ده محفور على درج البنك. الخواجة كان بيكتب حاجاته الخاصة بيه.</p>
      </section>
      <section className="pw-panel" aria-label="رف الإزايز">
        <p className="pw-label">رف الخلاصات</p>
        <div className="pw-shelf" role="radiogroup" aria-label="الإزايز">
          {ev.shelf.map((e) => (
            <button key={e} type="button" role="radio" aria-checked={bottle === e} className="pw-bottle" onClick={() => setBottle(e)}>
              <svg viewBox="0 0 40 64" aria-hidden="true">
                <rect x="15" y="2" width="10" height="9" rx="2" className="pw-bottle-cap" />
                <path d="M13 12 H27 V18 Q36 22 36 34 V58 Q36 62 32 62 H8 Q4 62 4 58 V34 Q4 22 13 18 Z" className="pw-bottle-glass" />
                <rect x="9" y="36" width="22" height="14" rx="1" className="pw-bottle-label" />
              </svg>
              <span>{e}</span>
            </button>
          ))}
        </div>
        <Answer busy={busy} ready={!!bottle} note={note} wrong={wrong} device="notebook" label={bottle ? `افتحوا إزازة ال${bottle}` : 'اختاروا إزازة'} onSubmit={() => submit({ type: 'bottle', essence: bottle })} />
      </section>
    </div>
  );
}

// ───────── 2 · the formula ─────────
export function Formula({ ev, send, wrong }: { ev: NonNullable<Evidence['formula']>; send: Send; wrong: number }) {
  const [drops, setDrops] = useState(() => ev.essences.map(() => 0));
  const { busy, note, submit } = useAnswer(send);
  const total = drops.reduce((a, b) => a + b, 0);
  const add = (i: number, d: number) => {
    setDrops((x) => x.map((v, j) => (j === i ? Math.max(0, Math.min(60, v + d)) : v)));
    if (d > 0) void sound.play('drop', 0.5);
  };
  return (
    <div className="pw-grid pw-grid-two">
      <section className="pw-paper pw-card" aria-label="كارت التركيبة">
        <p className="pw-doc-title">نسمة البحر · التركيبة</p>
        <table className="pw-table">
          <thead>
            <tr>
              <th>الخلاصة</th>
              <th>أجزاء</th>
            </tr>
          </thead>
          <tbody>
            {ev.essences.map((e, i) => (
              <tr key={e}>
                <td className="pw-hand">{e}</td>
                <td className="pw-hand pw-num">{arDigits(ev.summer[i]!)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="pw-hand pw-margin">{ev.rule}</p>
        <p className="pw-small">{ev.batchDate}. الفلاكون اللي على البنك بياخد {arDigits(ev.drops)} نقطة بالظبط.</p>
      </section>
      <section className="pw-panel" aria-label="بنك التركيب" data-device="bench">
        <p className="pw-label">بنك التركيب</p>
        <ul className="pw-bench">
          {ev.essences.map((e, i) => (
            <li key={e}>
              <span className="pw-bench-name">{e}</span>
              <button type="button" className="pw-btn pw-step" aria-label={`نقطة أقل ${e}`} onClick={() => add(i, -1)}>−</button>
              <input
                className="pw-input pw-count"
                inputMode="numeric"
                dir="ltr"
                aria-label={`عدد نقط ال${e}`}
                value={drops[i] || ''}
                placeholder="0"
                onChange={(x) => {
                  const v = Number(x.target.value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(0, 2) || 0);
                  setDrops((d) => d.map((old, j) => (j === i ? Math.min(60, v) : old)));
                }}
              />
              <button type="button" className="pw-btn pw-step" aria-label={`نقطة كمان ${e}`} onClick={() => add(i, 1)}>+</button>
            </li>
          ))}
        </ul>
        <div className="pw-flacon" role="meter" aria-valuemin={0} aria-valuemax={ev.drops} aria-valuenow={total} aria-label="الفلاكون">
          <span style={{ inlineSize: `${Math.min(100, (total / ev.drops) * 100)}%` }} className={total > ev.drops ? 'is-over' : undefined} />
        </div>
        <p className="pw-small">
          في الفلاكون {arDigits(total)} من {arDigits(ev.drops)} نقطة.
        </p>
        <Answer busy={busy} ready={total > 0} note={note} wrong={wrong} device="bench" label="اقفلوا الفلاكون وجرّبوا الدرج" onSubmit={() => submit({ type: 'formula', drops })} />
      </section>
    </div>
  );
}

// ───────── 3 · the tram tickets ─────────
function TicketArt({ t, stations }: { t: NonNullable<Evidence['tickets']>['tickets'][number]; stations: string[] }) {
  const hole = (x: number, y: number) => <circle cx={x} cy={y} r="8.5" className="pw-hole" />;
  return (
    <svg viewBox="0 0 220 344" className="pw-ticket" role="img" aria-label={`تذكرة ترام سنة ${t.year}`}>
      <rect x="1" y="1" width="218" height="342" rx="6" className="pw-ticket-paper" />
      <text x="110" y="24" textAnchor="middle" className="pw-ticket-head">ترام الرمل · درجة تانية</text>
      <text x="110" y="46" textAnchor="middle" className="pw-ticket-year">{arDigits(t.year)}</text>
      <text x="206" y="64" textAnchor="end" className="pw-ticket-sub">اليوم</text>
      {Array.from({ length: 31 }, (_, i) => {
        const x = 191 - (i % 7) * 28, y = 84 + Math.floor(i / 7) * 22;
        return (
          <g key={i}>
            <text x={x} y={y + 4} textAnchor="middle" className="pw-ticket-n">{arDigits(i + 1)}</text>
            {t.day === i + 1 && hole(x, y)}
          </g>
        );
      })}
      <text x="206" y="200" textAnchor="end" className="pw-ticket-sub">الشهر</text>
      {Array.from({ length: 12 }, (_, i) => {
        const x = 191 - (i % 6) * 34, y = 218 + Math.floor(i / 6) * 22;
        return (
          <g key={i}>
            <text x={x} y={y + 4} textAnchor="middle" className="pw-ticket-n">{arDigits(i + 1)}</text>
            {t.month === i + 1 && hole(x, y)}
          </g>
        );
      })}
      {stations.map((s, i) => {
        const x = i % 2 === 0 ? 206 : 104, y = 268 + Math.floor(i / 2) * 12.5;
        return (
          <g key={s}>
            <text x={x - 12} y={y + 3.5} textAnchor="end" className="pw-ticket-st">{s}</text>
            {t.station === i ? <circle cx={x - 4} cy={y} r="5" className="pw-hole" /> : <circle cx={x - 4} cy={y} r="2" className="pw-dot" />}
          </g>
        );
      })}
    </svg>
  );
}

export function Tickets({ ev, send, wrong }: { ev: NonNullable<Evidence['tickets']>; send: Send; wrong: number }) {
  const [station, setStation] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const ready = station !== '' && day !== '' && month !== '';
  return (
    <div className="pw-tickets-wrap">
      <section className="pw-panel" aria-label="علبة الصفيح" data-device="tin">
        <p className="pw-label">علبة صفيح «بسكويت كورونا» · {arDigits(ev.tickets.length)} تذكرة</p>
        <div className="pw-tickets">
          {ev.tickets.map((t) => (
            <TicketArt key={t.id} t={t} stations={ev.stations} />
          ))}
        </div>
        <p className="pw-small">الكمسري بيخرم التذكرة على اليوم والشهر والمحطة اللي نازل فيها. الخرم بياكل الرقم.</p>
      </section>
      <Answer busy={busy} ready={ready} note={note} wrong={wrong} device="tin" label="ده المشوار اللي بيتعاد" onSubmit={() => submit({ type: 'ticket', station: Number(station), day: Number(day), month: Number(month) })}>
        <div className="pw-fields">
          <label className="pw-field">
            <span>المحطة</span>
            <select className="pw-input" value={station} onChange={(e) => setStation(e.target.value)}>
              <option value="">–</option>
              {ev.stations.map((s, i) => <option key={s} value={i}>{s}</option>)}
            </select>
          </label>
          <label className="pw-field">
            <span>اليوم</span>
            <select className="pw-input" value={day} onChange={(e) => setDay(e.target.value)}>
              <option value="">–</option>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{arDigits(i + 1)}</option>)}
            </select>
          </label>
          <label className="pw-field">
            <span>الشهر</span>
            <select className="pw-input" value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="">–</option>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{arDigits(i + 1)}</option>)}
            </select>
          </label>
        </div>
      </Answer>
    </div>
  );
}

// ───────── 4 · the music box ─────────
const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];
function playBox(ev: NonNullable<Evidence['musicbox']>, onCol: (c: number | null) => void) {
  sound.unlock();
  const { ctx, out } = sound.graph();
  const t0 = ctx.currentTime + 0.1;
  const step = 0.42;
  for (let k = 0; k < ev.cols; k++) {
    const col = (ev.notch + k) % ev.cols;
    for (const p of ev.pins.filter((x) => x.col === col && !x.bent)) {
      const at = t0 + k * step;
      for (const [mul, amp] of [[1, 1], [2.76, 0.25], [5.4, 0.08]] as const) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = NOTES[p.tooth - 1]! * mul;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.22 * amp, at + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
        o.connect(g).connect(out);
        o.start(at);
        o.stop(at + 1.5);
      }
    }
  }
  const timers = Array.from({ length: ev.cols + 1 }, (_, k) =>
    setTimeout(() => onCol(k < ev.cols ? (ev.notch + k) % ev.cols : null), (0.1 + k * step) * 1000),
  );
  return () => timers.forEach(clearTimeout);
}

export function MusicBox({ ev, send, wrong }: { ev: NonNullable<Evidence['musicbox']>; send: Send; wrong: number }) {
  const [num, setNum] = useState('');
  const [col, setCol] = useState<number | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const { busy, note, submit } = useAnswer(send);
  useEffect(() => () => stop.current?.(), []);
  const CW = 40, RH = 30, X0 = 70, Y0 = 40;
  const cy = (tooth: number) => Y0 + (8 - tooth) * RH + RH / 2;
  return (
    <div className="pw-grid pw-grid-wide">
      <section className="pw-panel" aria-label="صندوق الموسيقى" data-device="musicbox">
        <div className="pw-row">
          <p className="pw-label">
            صندوق موسيقى، محفور على الغطا: <span className="pw-hand">«{ev.lid}»</span>
          </p>
          <button
            type="button"
            className="pw-btn"
            onClick={() => {
              stop.current?.();
              stop.current = playBox(ev, setCol);
            }}
          >
            ▶ لفّوا الزمبلك
          </button>
        </div>
        <div className="pw-scroll" tabIndex={0} aria-label="الأسطوانة، تتسحب يمين وشمال على الموبايل">
        <svg viewBox={`0 0 ${X0 + ev.cols * CW + 20} ${Y0 + 8 * RH + 30}`} className="pw-cylinder" role="img" aria-label="الأسطوانة مفرودة: الأعمدة هي الوقت، والصفوف هي سنان المشط من ١ لـ ٨">
          <rect x={X0} y={Y0} width={ev.cols * CW} height={8 * RH} className="pw-drum" />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i}>
              <line x1={X0} x2={X0 + ev.cols * CW} y1={cy(i + 1)} y2={cy(i + 1)} className="pw-drum-line" />
              <path d={`M${X0 - 46} ${cy(i + 1) - 6} H${X0 - 8} V${cy(i + 1) + 6} H${X0 - 46} Z`} className="pw-tooth" />
              <text x={X0 - 52} y={cy(i + 1) + 5} textAnchor="end" className="pw-tooth-n">{arDigits(i + 1)}</text>
            </g>
          ))}
          {Array.from({ length: ev.cols }, (_, c) => (
            <rect key={c} x={X0 + c * CW} y={Y0} width={CW} height={8 * RH} className={col === c ? 'pw-col is-on' : 'pw-col'} />
          ))}
          <path d={`M${X0 + ev.notch * CW + CW / 2} ${Y0 - 4} l-9 -16 h18 Z`} className="pw-start" />
          <text x={X0 + ev.notch * CW + CW / 2} y={Y0 - 24} textAnchor="middle" className="pw-start-label">العلامة</text>
          {ev.pins.map((p, i) => {
            const x = X0 + p.col * CW + CW / 2, y = cy(p.tooth);
            return p.bent ? (
              <path key={i} d={`M${x - 4} ${y + 6} L${x + 7} ${y - 3}`} className="pw-pin-bent" />
            ) : (
              <circle key={i} cx={x} cy={y} r="7" className="pw-pin" />
            );
          })}
        </svg>
        </div>
        <p className="pw-small">الأسطوانة مفرودة. لما الزمبلك يلف، الأعمدة بتعدّي على المشط واحد ورا التاني من الشمال لليمين، ولما توصل للآخر بتلف تاني من الأول. الدبوس بيضرب السنّة اللي في صفّه.</p>
      </section>
      <aside className="pw-side">
        <Answer busy={busy} ready={num.length > 0} note={note} wrong={wrong} device="musicbox" label={num ? `الرقم ${arDigits(num)}` : 'اكتبوا الرقم'} onSubmit={() => submit({ type: 'musicbox', number: num })}>
          <label className="pw-field">
            <span>الرقم اللي ماتنساهوش</span>
            <input className="pw-input" inputMode="numeric" dir="ltr" value={num} onChange={(e) => setNum(e.target.value.replace(/[^0-9٠-٩]/g, '').slice(0, 8))} autoComplete="off" />
          </label>
        </Answer>
      </aside>
    </div>
  );
}

// ───────── 5 · the claims ─────────
function InkLetter({ c, picked, onPick }: { c: NonNullable<Evidence['claims']>['claims'][number]; picked: boolean; onPick: () => void }) {
  const words = c.ink ? c.ink.split(' ') : [];
  const [heat, setHeat] = useState<number[]>(() => words.map(() => 0));
  const [down, setDown] = useState(false);
  const warm = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const i = el?.dataset.w;
    if (i == null || el?.closest('[data-letter]') !== ref.current) return;
    setHeat((h) => h.map((v, j) => (j === Number(i) ? Math.min(1, v + 0.34) : v)));
  };
  const ref = useRef<HTMLDivElement>(null);
  return (
    <article className={`pw-paper pw-claim${picked ? ' is-picked' : ''}`} aria-label={`طلب رقم ${c.no}`}>
      <header className="pw-claim-head">
        <span className="pw-doc-title">طلب وراثة رقم {arDigits(c.no)}</span>
        <button type="button" className="pw-btn pw-btn-small" aria-pressed={picked} onClick={onPick}>
          {picked ? 'ده اللي اخترناه' : 'اختاروا ده'}
        </button>
      </header>
      <p className="pw-hand pw-claim-text">{c.text}</p>
      <div
        ref={ref}
        data-letter
        className={`pw-ink${down ? ' is-warming' : ''}`}
        onPointerDown={(e) => {
          setDown(true);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          warm(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => down && warm(e.clientX, e.clientY)}
        onPointerUp={() => setDown(false)}
        onPointerCancel={() => setDown(false)}
      >
        <p className="pw-hand" aria-hidden={heat.every((h) => h < 0.6)}>
          {words.length ? (
            words.map((w, i) => (
              <span key={i} data-w={i} style={{ opacity: heat[i] }}>
                {w}{' '}
              </span>
            ))
          ) : (
            <span className="pw-ink-blank">&nbsp;</span>
          )}
        </p>
      </div>
      <button
        type="button"
        className="pw-btn pw-btn-small"
        onClick={() => {
          void sound.play('match', 0.4);
          setHeat(words.map(() => 1));
        }}
      >
        قرّبوا اللمبة من الجواب كله
      </button>
    </article>
  );
}

export function Claims({ ev, send, wrong }: { ev: NonNullable<Evidence['claims']>; send: Send; wrong: number }) {
  const [no, setNo] = useState<number | null>(null);
  const { busy, note, submit } = useAnswer(send);
  return (
    <div className="pw-claims-wrap" data-device="lamp">
      <p className="pw-small">الأستاذ فهمي شال الأسامي من الطلبات. اسحبوا صباعكم على النص الفاضي تحت كل جواب، زي ما تكون اللمبة بتسخّن الورق.</p>
      <div className="pw-claims">
        {ev.claims.map((c) => (
          <InkLetter key={c.no} c={c} picked={no === c.no} onPick={() => setNo(c.no)} />
        ))}
      </div>
      <Answer busy={busy} ready={no != null} note={note} wrong={wrong} device="lamp" label={no != null ? `صاحب الطلب رقم ${arDigits(no)} هو اللي يعرف` : 'اختاروا طلب'} onSubmit={() => submit({ type: 'claim', no: no! })} />
    </div>
  );
}

// ───────── 6 · the label ─────────
export function Label({ ev, send, wrong }: { ev: NonNullable<Evidence['label']>; send: Send; wrong: number }) {
  const [letters, setLetters] = useState<string[]>([]);
  const [heir, setHeir] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const type = (g: string) => {
    if (letters.length >= 10) return;
    void sound.play('key', 0.45);
    setLetters((l) => [...l, g]);
  };
  return (
    <div className="pw-grid pw-grid-two" data-device="typewriter">
      <section className="pw-panel" aria-label="جدول الحروف">
        <p className="pw-label">جدول الحروف (من درج البنك)</p>
        <ChartCard chart={ev.chart} />
      </section>
      <section className="pw-panel" aria-label="اللوحة">
        <p className="pw-label">لوحة إزازة نسمة البحر اللي هتتحط على القبر</p>
        <div className="pw-label-plate" aria-live="polite">
          <span className="pw-greek" dir="ltr">{letters.join('') || '·'}</span>
        </div>
        <div className="pw-keys" aria-label="حروف الآلة الكاتبة">
          {[...ev.chart].sort((a, b) => a[0].localeCompare(b[0])).map(([g]) => (
            <button key={g} type="button" className="pw-key pw-greek" onClick={() => type(g)}>
              {g}
            </button>
          ))}
          <button type="button" className="pw-key pw-key-wide" onClick={() => setLetters((l) => l.slice(0, -1))}>
            امسح حرف
          </button>
        </div>
        <Answer busy={busy} ready={letters.length > 0 && !!heir} note={note} wrong={wrong} device="typewriter" label="اقروا الوصية" onSubmit={() => submit({ type: 'label', letters, heir })}>
          <fieldset className="pw-people">
            <legend>الوريث</legend>
            {ev.people.map((p) => (
              <label key={p.id} className="pw-person">
                <input type="radio" name="heir" value={p.id} checked={heir === p.id} onChange={() => setHeir(p.id)} />
                <span>{p.name}</span>
              </label>
            ))}
          </fieldset>
        </Answer>
      </section>
    </div>
  );
}
