import { useMemo, useState, type ReactNode } from 'react';
import type { ActionOutcome } from '@bv/engine';
import { arDigits } from '@bv/engine';
import type { Boot, Evidence, GoldenAction, MaskRegion, PersonId, Track } from '../shared.ts';
import { Mask } from './Mask.tsx';
import { sound } from './sound.ts';

export type Send = (a: GoldenAction) => Promise<ActionOutcome | null>;

export const PEOPLE: Record<PersonId, { name: string; role: string }> = {
  hartley: { name: 'إدموند هارتلي', role: 'مدير البعثة' },
  marcel: { name: 'مارسيل دونوا', role: 'المصوّر' },
  evelyn: { name: 'إيفلين هارتلي', role: 'الرسّامة، بنت أخت المدير' },
  hassan: { name: 'حسن لبيب', role: 'مفتش الآثار' },
  reis: { name: 'الريّس عبد الصمد', role: 'رئيس العمّال، من قفط' },
  younis: { name: 'يونس', role: 'ابن الريّس، ١٧ سنة' },
  bekheet: { name: 'عم بخيت', role: 'الطبّاخ' },
};

/** Sends one answer and keeps the in-fiction reply on screen. */
function useAnswer(send: Send) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  async function submit(a: GoldenAction) {
    if (busy) return;
    setBusy(true);
    setNote(null);
    sound.unlock();
    const out = await send(a);
    setBusy(false);
    if (!out) return;
    if (!out.correct) {
      sound.play('wrong', 0.6);
      setNote({ text: out.note ?? 'لأ.', ok: false });
    }
  }
  return { busy, note, submit };
}

function Answer({ children, busy, ready, note, wrong, device, onSubmit, label = 'سجّلوا الإجابة' }: {
  children?: ReactNode;
  busy: boolean;
  ready: boolean;
  note: { text: string; ok: boolean } | null;
  wrong: number;
  device: string;
  onSubmit: () => void;
  label?: string;
}) {
  return (
    <form
      className="gf-answer"
      data-device={device}
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !busy) onSubmit();
      }}
    >
      {children}
      <button type="submit" className="gf-btn gf-btn-primary" disabled={!ready || busy}>
        {busy ? 'بنراجع…' : label}
      </button>
      <p className="gf-note" role="status" aria-live="polite">
        {note?.text}
        {wrong >= 1 && <span className="gf-warn">الغلطة الجاية هتقفل الأداة دي شوية.</span>}
      </p>
    </form>
  );
}

// ───────── 1 · the telegram ─────────
export function Telegram({ ev, send, wrong }: { ev: NonNullable<Evidence['telegram']>; send: Send; wrong: number }) {
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null, null, null]);
  const [filter, setFilter] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const byId = useMemo(() => new Map(ev.book.map((e) => [e.id, e])), [ev.book]);
  const shown = ev.book.filter((e) => !filter || e.code.includes(filter.toUpperCase()) || e.meaning.includes(filter.toUpperCase()));

  function place(id: string) {
    setSlots((s) => {
      const i = s.indexOf(null);
      if (i === -1) return s;
      const next = [...s];
      next[i] = id;
      return next;
    });
    sound.play('tick', 0.4);
  }

  return (
    <div className="gf-grid gf-grid-telegram">
      <section className="gf-paper gf-telegram" aria-label="البرقية">
        <header className="gf-telegram-head">
          <span>EGYPTIAN STATE TELEGRAPHS</span>
          <span>LUXOR · 13 JAN 1924 · 14.40</span>
        </header>
        <p className="gf-telegram-to" dir="ltr">TO: ANTIQUITIES SERVICE QENA · FROM: LABIB · PRIVATE</p>
        <ol className="gf-tape" dir="ltr">
          {ev.words.map((w, i) => (
            <li key={i}>
              <span className="gf-tape-word">{w}</span>
              <button type="button" className="gf-slot" onClick={() => setSlots((s) => s.map((x, j) => (j === i ? null : x)))} aria-label={`امسح معنى الكلمة ${i + 1}`} disabled={!slots[i]}>
                {slots[i] ? byId.get(slots[i]!)?.meaning : '· · ·'}
              </button>
            </li>
          ))}
        </ol>
        <Answer busy={busy} ready={slots.every(Boolean)} note={note} wrong={wrong} device="codebook" onSubmit={() => submit({ type: 'telegram', ids: slots as string[] })} label="ده نص البرقية" />
      </section>

      <section className="gf-paper gf-codebook" aria-label="كتاب الشفرة" data-device="codebook">
        <div className="gf-flyleaf" dir="ltr">
          <p className="gf-latin">ANTIQUITIES SERVICE · CONFIDENTIAL CODE · 1921 EDITION</p>
          <p className="gf-latin gf-rule">
            <em>Rule 4.</em> An inspector sending a private message transmits each code word <strong>written backwards</strong>, letter by letter, so that a curious clerk reads nonsense.
          </p>
        </div>
        <label className="gf-filter">
          <span>دوّر في الكتاب</span>
          <input dir="ltr" value={filter} onChange={(e) => setFilter(e.target.value.slice(0, 20))} placeholder="KOBAR" autoComplete="off" />
        </label>
        <ul className="gf-book" dir="ltr">
          {shown.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => place(e.id)} disabled={slots.includes(e.id) || !slots.includes(null)}>
                <span className="gf-code">{e.code}</span>
                <span className="gf-meaning">{e.meaning}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// ───────── 2 · the light table ─────────
export function LightTable({ ev, send, wrong }: { ev: NonNullable<Evidence['lightTable']>; send: Send; wrong: number }) {
  const [mirrored, setMirrored] = useState(true);
  const [positive, setPositive] = useState(false);
  const [picked, setPicked] = useState<MaskRegion[]>([]);
  const { busy, note, submit } = useAnswer(send);
  const toggle = (r: MaskRegion) => {
    sound.play('tick', 0.4);
    setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : p.length >= 3 ? p : [...p, r]));
  };

  return (
    <div className="gf-grid gf-grid-light">
      <section className="gf-lightbox" aria-label={`اللوح الزجاج رقم ${ev.plate}`} data-device="lighttable">
        <p className="gf-caption">
          لوح رقم {arDigits(ev.plate)} · القناع في مكانه في المقبرة، ٢٠ ديسمبر · تصوير البعثة
        </p>
        <div className={`gf-plate${positive ? ' is-positive' : ''}`}>
          <div className="gf-plate-glass" style={{ transform: mirrored ? 'scaleX(-1)' : undefined }}>
            <span className="gf-tab-mark" aria-hidden="true" />
            <Mask id="plate" marks={ev.marks} band={ev.band} tone="plate" />
          </div>
        </div>
        <div className="gf-tools">
          <button type="button" className="gf-btn" aria-pressed={!mirrored} onClick={() => { setMirrored((m) => !m); sound.play('glass', 0.5); }}>
            اقلب اللوح
          </button>
          <button type="button" className="gf-btn" aria-pressed={positive} onClick={() => setPositive((p) => !p)}>
            اعكس الألوان
          </button>
        </div>
        <p className="gf-lid">
          على غطا علبة الألواح، بخط مارسيل: «اللوح يتبص عليه والنوتش في الركن <strong>اللي فوق على اليمين</strong>. غير كده الصورة معكوسة.»
        </p>
      </section>

      <section className="gf-object" aria-label="القناع اللي في الصندوق">
        <p className="gf-caption">القناع اللي في الصندوق، تحت اللمبة، النهارده الصبح. علّموا على تلات علامات.</p>
        <Mask id="replica" marks={ev.replica} band={ev.band} picked={picked} onPick={toggle} />
        <Answer busy={busy} ready={picked.length === 3} note={note} wrong={wrong} device="lighttable" onSubmit={() => submit({ type: 'mirror', regions: picked })} label={`العلامات دي في الناحية الغلط (${arDigits(picked.length)} من ٣)`} />
      </section>
    </div>
  );
}

// ───────── 3 · the crates ─────────
export function Crates({ ev, send, wrong }: { ev: NonNullable<Evidence['crates']>; send: Send; wrong: number }) {
  const [pick, setPick] = useState<number | null>(null);
  const { busy, note, submit } = useAnswer(send);
  // Unit weights can be quarter-kilos (a glass plate is 0.25): never round those away.
  const kg = (n: number) => arDigits(Number.isInteger(Math.round(n * 100) / 10) ? n.toFixed(1) : n.toFixed(2));
  return (
    <div className="gf-grid gf-grid-crates">
      <section className="gf-paper gf-manifest" aria-label="كشف الشحن">
        <h3 className="gf-doc-title">كشف الصناديق، المركب «دلتا»، ١٤ يناير ١٩٢٤</h3>
        <table>
          <thead>
            <tr>
              <th scope="col">رقم</th>
              <th scope="col">الصندوق</th>
              <th scope="col">المحتوى</th>
              <th scope="col">الوزن المكتوب</th>
              <th scope="col">الميزان النهارده</th>
            </tr>
          </thead>
          <tbody>
            {ev.crates.map((c) => (
              <tr key={c.no} className={pick === c.no ? 'is-picked' : ''} onClick={() => setPick(c.no)}>
                <th scope="row">
                  <button type="button" className="gf-crate-no" aria-pressed={pick === c.no} onClick={() => setPick(c.no)}>
                    {arDigits(c.no)}
                  </button>
                </th>
                <td>
                  {c.label}
                  <span className="gf-small">{c.big ? 'صندوق كبير' : 'صندوق صغير'}</span>
                </td>
                <td>
                  {c.items.map((i) => (
                    <span key={i.name} className="gf-item">
                      {arDigits(i.count)} × {i.name}
                    </span>
                  ))}
                  {c.note && <span className="gf-margin">{c.note}</span>}
                </td>
                <td className="gf-num">{kg(c.declared)}</td>
                <td className="gf-num gf-scale">{kg(c.weighed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <aside className="gf-side-docs">
        <section className="gf-paper gf-card" aria-label="أوزان الوحدة">
          <h3 className="gf-doc-title">كارت التغليف (أوزان بالكيلو)</h3>
          <ul className="gf-units">
            {ev.units.map((u) => (
              <li key={u.name}>
                <span>{u.name}</span>
                <span className="gf-num">{kg(u.kg)}</span>
              </li>
            ))}
          </ul>
          <p className="gf-small">وزن الصندوق «فاضي بالقش» محسوب فيه التغليف.</p>
        </section>
        <section className="gf-paper gf-card gf-hassan-note">
          <p>من نوتة حسن لبيب، ٢٠ ديسمبر: «القناع اتوزن على ميزان البعثة: {kg(ev.maskKg)} كيلو. دهب مطروق على قلب من الكتّان والجبس.»</p>
        </section>
        <Answer busy={busy} ready={pick != null} note={note} wrong={wrong} device="scale" onSubmit={() => submit({ type: 'crate', no: pick! })} label={pick != null ? `القناع الحقيقي في صندوق ${arDigits(pick)}` : 'اختاروا صندوق'} />
      </aside>
    </div>
  );
}

// ───────── 4 · the tracks ─────────
const SOLE: Record<Boot['sole'], string> = {
  hob: 'جزمة إنجليزي بمسامير في النعل',
  star: 'نعل كاوتش، في الكعب نجمة (جزم المصلحة)',
  heel: 'جزمة ستّاتي بكعب صغير',
  slipper: 'مداس جلد، من غير كعب',
  bare: 'حافي',
};

function Sole({ sole, size = 34 }: { sole: Boot['sole']; size?: number }) {
  return (
    <svg viewBox="0 0 30 60" width={size / 2} height={size} className="gf-sole" aria-hidden="true">
      <path d="M15 2 C26 2 28 18 26 30 C24 42 22 46 22 52 C22 58 8 58 8 52 C8 46 6 42 4 30 C2 18 4 2 15 2 Z" fill="var(--gf-sand-dark)" />
      {sole === 'hob' && [8, 14, 20, 26, 34].flatMap((y) => [10, 15, 20].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="var(--gf-sepia)" />))}
      {sole === 'hob' && [48, 53].flatMap((y) => [12, 18].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="var(--gf-sepia)" />))}
      {sole === 'star' && <path d="M15 44 l2 4 l4 0 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 0 Z" fill="var(--gf-sepia)" />}
      {sole === 'heel' && <rect x="10" y="46" width="10" height="9" rx="2" fill="var(--gf-sepia)" />}
      {sole === 'slipper' && <path d="M8 10 Q15 4 22 10" stroke="var(--gf-sepia)" strokeWidth="1.5" fill="none" />}
      {sole === 'bare' && [6, 11, 16, 21, 25].map((x, i) => <circle key={x} cx={x} cy={i === 0 ? 6 : 4 + i} r={i === 0 ? 3 : 2} fill="var(--gf-sepia)" />)}
    </svg>
  );
}

function TrackSketch({ tracks }: { tracks: Track[] }) {
  // Three paths from the house (bottom) to the shaft mouth (top). Drawn, not to scale; Evelyn's notes carry the lengths.
  const lanes: Record<string, number> = { a: 120, b: 210, c: 300 };
  return (
    <svg viewBox="0 0 420 380" className="gf-sketch" role="img" aria-label="رسم إيفلين للآثار على حافة البير">
      <rect x="0" y="0" width="420" height="380" fill="var(--gf-sand)" />
      <rect x="110" y="20" width="200" height="56" fill="var(--gf-sepia)" opacity="0.85" />
      <text x="210" y="54" textAnchor="middle" className="gf-sketch-label gf-on-dark">فتحة البير</text>
      <text x="210" y="368" textAnchor="middle" className="gf-sketch-label">ناحية بيت البعثة</text>
      {tracks.map((t) => {
        const x = lanes[t.id]!;
        const steps = t.sole === 'slipper' ? 6 : 7;
        return (
          <g key={t.id}>
            {Array.from({ length: steps }, (_, i) => {
              const y = 320 - i * 36;
              const dx = i % 2 ? 9 : -9;
              return (
                <g key={i} transform={`translate(${x + dx - 7} ${y}) scale(0.5)`} opacity={t.sole === 'slipper' ? 0.95 : 0.7}>
                  <path d="M15 2 C26 2 28 18 26 30 C24 42 22 46 22 52 C22 58 8 58 8 52 C8 46 6 42 4 30 C2 18 4 2 15 2 Z" fill="var(--gf-sand-dark)" stroke="var(--gf-sepia)" strokeWidth="1.5" />
                </g>
              );
            })}
            {t.sole === 'hob' &&
              [0, 1, 2].map((i) => (
                <g key={`back${i}`} transform={`translate(${x + 34 + (i % 2 ? 6 : -6)} ${120 + i * 84}) scale(0.42)`}>
                  <path d="M15 2 C26 2 28 18 26 30 C24 34 6 34 4 30 C2 18 4 2 15 2 Z" fill="var(--gf-sand-dark)" stroke="var(--gf-sepia)" strokeWidth="1.5" />
                </g>
              ))}
            <circle cx={x} cy="96" r="13" fill="var(--gf-paper)" stroke="var(--gf-sepia)" />
            <text x={x} y="101" textAnchor="middle" className="gf-sketch-letter">{t.id.toUpperCase()}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Tracks({ ev, send, wrong }: { ev: NonNullable<Evidence['tracks']>; send: Send; wrong: number }) {
  const [who, setWho] = useState<Record<string, PersonId | ''>>({ a: '', b: '', c: '' });
  const { busy, note, submit } = useAnswer(send);
  const ids = Object.keys(PEOPLE) as PersonId[];
  return (
    <div className="gf-grid gf-grid-tracks">
      <section className="gf-paper gf-card" aria-label="كراسة إيفلين">
        <h3 className="gf-doc-title">كراسة إيفلين، الفجر، قبل ما العمّال يدوسوا الرمل</h3>
        <TrackSketch tracks={ev.tracks} />
        <ul className="gf-track-notes">
          {ev.tracks.map((t) => (
            <li key={t.id}>
              <span className="gf-track-id">{t.id.toUpperCase()}</span>
              <Sole sole={t.sole} />
              <div>
                <p>
                  {SOLE[t.sole]} · الطول <span dir="ltr" className="gf-latin">{t.inches} in.</span>
                </p>
                <p className="gf-small">{t.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="gf-paper gf-card" aria-label="الجزم قدّام الباب">
        <h3 className="gf-doc-title">الجزم على عتبة بيت البعثة الصبح، ومقاساتها من دفتر الجزمجي (سنتي)</h3>
        <ul className="gf-boots">
          {ev.boots.map((b) => (
            <li key={b.who}>
              <Sole sole={b.sole} size={42} />
              <span>
                <strong>{PEOPLE[b.who].name}</strong>
                <span className="gf-small">{SOLE[b.sole]}</span>
              </span>
              <span className="gf-num">{arDigits(b.cm.toFixed(1))}</span>
            </li>
          ))}
        </ul>
        <Answer
          busy={busy}
          ready={!!(who.a && who.b && who.c)}
          note={note}
          wrong={wrong}
          device="sketch"
          onSubmit={() => submit({ type: 'tracks', a: who.a as PersonId, b: who.b as PersonId, c: who.c as PersonId })}
          label="دي أصحاب الآثار"
        >
          <div className="gf-fields">
            {(['a', 'b', 'c'] as const).map((k) => (
              <label key={k}>
                <span>أثر {k.toUpperCase()}</span>
                <select value={who[k]} onChange={(e) => setWho((w) => ({ ...w, [k]: e.target.value as PersonId }))}>
                  <option value="">اختاروا…</option>
                  {ids.map((p) => (
                    <option key={p} value={p}>
                      {PEOPLE[p].name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </Answer>
      </section>
    </div>
  );
}

// ───────── 5 · the receipt ─────────
const ALMANAC = [
  ['١ هاتور ١٦٤٠', '١١ نوفمبر ١٩٢٣', '٢ ربيع الآخر ١٣٤٢'],
  ['١ كيهك ١٦٤٠', '١١ ديسمبر ١٩٢٣', '٣ جمادى الأولى ١٣٤٢'],
  ['١ طوبة ١٦٤٠', '١٠ يناير ١٩٢٤', '٣ جمادى الآخرة ١٣٤٢'],
  ['١ أمشير ١٦٤٠', '٩ فبراير ١٩٢٤', '٤ رجب ١٣٤٢'],
];

export function Receipt({ ev, send, wrong }: { ev: NonNullable<Evidence['receipt']>; send: Send; wrong: number }) {
  const [day, setDay] = useState('');
  const [month, setMonth] = useState<'' | '12' | '1'>('');
  const { busy, note, submit } = useAnswer(send);
  const d = Number(day.replace(/[٠-٩]/g, (x) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))));
  return (
    <div className="gf-grid gf-grid-receipt">
      <section className="gf-paper gf-receipt" aria-label="الإيصال">
        <p className="gf-receipt-head">محل الحاج متولي الدهّاب · الأقصر، سكة المحطة</p>
        <p className="gf-doc">
          استلمت من الولد يونس ابن الريّس عبد الصمد القفطي تمن أربعين ورقة دهب عيار ٢٢، مقاس الكف، مطروقة رقيقة للتذهيب. والله على ما أقول شهيد.
        </p>
        <p className="gf-doc gf-receipt-date">تحريرًا في {ev.coptic}</p>
        <p className="gf-small">لقيناه مطبّق في جيب جلابية الريّس، تحت المخدّة.</p>
      </section>

      <section className="gf-paper gf-card gf-almanac" aria-label="النتيجة">
        <h3 className="gf-doc-title">نتيجة الجيب، سنة ١٩٢٤ · أوائل الشهور</h3>
        <table>
          <thead>
            <tr>
              <th scope="col">قبطي</th>
              <th scope="col">إفرنجي</th>
              <th scope="col">هجري</th>
            </tr>
          </thead>
          <tbody>
            {ALMANAC.map((r) => (
              <tr key={r[0]}>
                {r.map((c) => (
                  <td key={c}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="gf-small">الشهر القبطي تلاتين يوم. الفلاحين والتجّار في الصعيد بيأرّخوا بيه.</p>
      </section>

      <section className="gf-paper gf-card gf-notebook" aria-label="كشكول يونس">
        <h3 className="gf-doc-title">كشكول يونس: المشاوير</h3>
        <ul>
          {ev.errands.map((e) => {
            const [m, dd] = e.day.split('-');
            return (
              <li key={e.day + e.text}>
                <span className="gf-num">{arDigits(`${Number(dd)}/${m}`)}</span>
                <span>{e.text}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <Answer busy={busy} ready={d >= 1 && d <= 31 && !!month} note={note} wrong={wrong} device="almanac" onSubmit={() => submit({ type: 'receipt', day: d, month: Number(month) as 12 | 1 })} label="ده يوم الإيصال">
        <div className="gf-fields">
          <label>
            <span>اليوم</span>
            <input inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value.slice(0, 2))} autoComplete="off" />
          </label>
          <label>
            <span>الشهر</span>
            <select value={month} onChange={(e) => setMonth(e.target.value as '12' | '1')}>
              <option value="">اختاروا…</option>
              <option value="12">ديسمبر ١٩٢٣</option>
              <option value="1">يناير ١٩٢٤</option>
            </select>
          </label>
        </div>
      </Answer>
    </div>
  );
}

// ───────── 6 · the last plate ─────────
export function LastPlate({ ev, send, wrong }: { ev: NonNullable<Evidence['shadow']>; send: Send; wrong: number }) {
  const [time, setTime] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const M = 30; // px per metre
  const size = 16;
  const base: [number, number] = [2, 2];
  const px = (x: number) => 20 + x * M;
  const py = (y: number) => 20 + (size - y) * M;
  const tip: [number, number] = [base[0] + ev.tip[0], base[1] + ev.tip[1]];
  const cols = 'ABCDEFGHIJKLMNOPQ';
  return (
    <div className="gf-grid gf-grid-plate">
      <section className="gf-print" aria-label="آخر لوح في شاسيه مارسيل">
        <p className="gf-caption">شاسيه رقم ٧ (بتاع مارسيل) · اللوح الأخير، اتحمّض النهارده · متصوّر من فوق السقالة</p>
        <div className="gf-scroll" tabIndex={0} aria-label="اللوح، يتسحب يمين وشمال على الموبايل">
        <svg viewBox={`0 0 ${size * M + 40} ${size * M + 40}`} className="gf-photo" role="img" aria-label="صورة من فوق لفتحة البير والشاخص وظله على شبكة متر في متر">
          <rect width="100%" height="100%" fill="var(--gf-sand)" />
          {Array.from({ length: size * 2 + 1 }, (_, i) => (
            <g key={i}>
              <line x1={px(i / 2)} y1={py(0)} x2={px(i / 2)} y2={py(size)} stroke="var(--gf-sepia)" strokeWidth={i % 2 ? 0.5 : 1.2} strokeDasharray={i % 2 ? '3 4' : undefined} opacity={i % 2 ? 0.35 : 0.55} />
              <line x1={px(0)} y1={py(i / 2)} x2={px(size)} y2={py(i / 2)} stroke="var(--gf-sepia)" strokeWidth={i % 2 ? 0.5 : 1.2} strokeDasharray={i % 2 ? '3 4' : undefined} opacity={i % 2 ? 0.35 : 0.55} />
            </g>
          ))}
          {Array.from({ length: size + 1 }, (_, i) => (
            <g key={`l${i}`} className="gf-stake">
              <text x={px(i)} y={py(0) + 14} textAnchor="middle">{cols[i]}</text>
              <text x={px(0) - 8} y={py(i) + 4} textAnchor="end">{i}</text>
            </g>
          ))}
          <rect x={px(9)} y={py(14)} width={M * 4} height={M * 2} fill="var(--gf-sepia)" opacity="0.88" />
          <text x={px(11)} y={py(13) + 4} textAnchor="middle" className="gf-on-dark gf-small-svg">فتحة البير</text>
          {/* The pole carries a round brass disc on top: its shadow is the dark spot that marks the tip. */}
          <line x1={px(base[0])} y1={py(base[1])} x2={px(tip[0])} y2={py(tip[1])} stroke="var(--gf-sepia)" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
          <circle cx={px(tip[0])} cy={py(tip[1])} r="7" fill="var(--gf-sepia)" opacity="0.85" />
          <circle cx={px(base[0])} cy={py(base[1])} r="6" fill="var(--gf-red)" stroke="var(--gf-sepia)" strokeWidth="2" />
          <g transform={`translate(${px(size) - 18} ${py(size) + 34})`} className="gf-north">
            <path d="M0 -22 L6 0 L0 -5 L-6 0 Z" fill="var(--gf-sepia)" />
            <text y="14" textAnchor="middle">ش</text>
          </g>
        </svg>
        </div>
        <p className="gf-small">الشاخص الأحمر طوله ٢ متر وفوقه قرص نحاس، مغروز عند تقاطع {cols[base[0]]}{arDigits(base[1])}. ظل القرص هو الدايرة اللي في آخر الظل. الخطوط المتقطّعة كل نص متر.</p>
      </section>
      <aside className="gf-side-docs">
        <section className="gf-paper gf-card" aria-label="جدول إيفلين">
          <h3 className="gf-doc-title">من كراسة المساحة: طول ظل الشاخص (٢ متر)، الأقصر، منتصف يناير</h3>
          <table className="gf-shadow-table">
            <tbody>
              {ev.table.map((r) => (
                <tr key={r.time}>
                  <td className="gf-num">{arDigits(r.time)}</td>
                  <td className="gf-num">{arDigits(r.metres.toFixed(1))} م</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="gf-paper gf-card">
          <p>أقوال مارسيل دونوا: «من الساعة ٣ لحد ٦ كنت قافل على نفسي في الدارك روم بحمّض ألواح الأسبوع. ماشفتش حسن أفندي خالص بعد الضهر.»</p>
        </section>
        <Answer busy={busy} ready={!!time} note={note} wrong={wrong} device="darkroom" onSubmit={() => submit({ type: 'shadow', time })} label="الصورة دي اتاخدت الساعة دي">
          <label className="gf-fields">
            <span>الساعة</span>
            <select value={time} onChange={(e) => setTime(e.target.value)}>
              <option value="">اختاروا…</option>
              {ev.table.map((r) => (
                <option key={r.time} value={r.time}>
                  {arDigits(r.time)}
                </option>
              ))}
            </select>
          </label>
        </Answer>
      </aside>
    </div>
  );
}

// ───────── 7 · the report ─────────
export function Report({ ev, send, wrong, times }: { ev: NonNullable<Evidence['report']>; send: Send; wrong: number; times: string[] }) {
  const [culprit, setCulprit] = useState<PersonId | ''>('');
  const [hid, setHid] = useState<PersonId | ''>('');
  const [crate, setCrate] = useState('');
  const [time, setTime] = useState('');
  const { busy, note, submit } = useAnswer(send);
  const no = Number(crate.replace(/[٠-٩]/g, (x) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))));
  const person = (value: PersonId | '', set: (p: PersonId) => void) => (
    <select value={value} onChange={(e) => set(e.target.value as PersonId)}>
      <option value="">اختاروا…</option>
      {ev.people.map((p) => (
        <option key={p} value={p}>
          {PEOPLE[p].name}، {PEOPLE[p].role}
        </option>
      ))}
    </select>
  );
  return (
    <section className="gf-paper gf-report" aria-label="التقرير لمأمور مركز قنا">
      <h3 className="gf-doc-title">برقية عاجلة لمأمور مركز قنا: المركب «دلتا» بيوصل الرصيف الساعة ٣</h3>
      <p className="gf-doc">الإجابة اللي هتتبعت دي مفيش رجوع فيها: المأمور هيوقّف المركب ويفتح صندوق واحد قدّام الناس كلها.</p>
      <Answer busy={busy} ready={!!(culprit && hid && no && time)} note={note} wrong={wrong} device="telegraph" onSubmit={() => submit({ type: 'report', culprit: culprit as PersonId, crate: no, time, hid: hid as PersonId })} label="ابعتوا البرقية">
        <div className="gf-fields gf-fields-report">
          <label>
            <span>اللي زقّ حسن لبيب في البير</span>
            {person(culprit, setCulprit)}
          </label>
          <label>
            <span>الصندوق اللي فيه القناع الحقيقي</span>
            <input inputMode="numeric" value={crate} onChange={(e) => setCrate(e.target.value.slice(0, 3))} autoComplete="off" />
          </label>
          <label>
            <span>الساعة اللي كان فيها على الحافة</span>
            <select value={time} onChange={(e) => setTime(e.target.value)}>
              <option value="">اختاروا…</option>
              {times.map((t) => (
                <option key={t} value={t}>
                  {arDigits(t)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>اللي خبّى إيصال الدهب</span>
            {person(hid, setHid)}
          </label>
        </div>
      </Answer>
    </section>
  );
}
