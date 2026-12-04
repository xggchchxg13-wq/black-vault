import { useState } from 'react';
import type { BlackVaultAction, BlackVaultView, Owner, Shape, TapePiece } from '../shared.ts';
import { hasRecordings, playTape, recording, tone } from './audio.ts';
import { sound } from './sound.ts';
import shelfArt from '../assets/shelf.webp';
import benchArt from '../assets/workbench.webp';

// Chapter art, optional until supplied.
const art = import.meta.glob<string>('../assets/{alcove,deck}.jpg', { eager: true, query: '?url', import: 'default' });
const alcoveArt = art['../assets/alcove.jpg'] ?? shelfArt;
const deckArt = art['../assets/deck.jpg'] ?? benchArt;

const briefing = Object.values(
  import.meta.glob<string>('../assets/handler-briefing.mp3', { eager: true, query: '?url', import: 'default' }),
)[0];

const NAMES: Record<Owner, string> = { watchmaker: 'الساعاتي', chemist: 'الكيميائي', silent: 'الصامت', bookbinder: 'الورّاق' };
const SHAPE_NAMES: Record<Shape, string> = { triangle: 'مثلث', square: 'مربع', circle: 'دايرة', cross: 'صليب' };

type Act = (action: BlackVaultAction) => void;

export function Tapes({ view, act, onNext }: { view: BlackVaultView; act: Act; onNext: () => void }) {
  const { cassette, splice, deck, dialled, meeting } = view;
  const step = view.step;
  return (
    <div className="desk">
      <img className="scene" src={step === 'deck' || step === 'number' ? deckArt : alcoveArt} alt="ركن تسجيلات مستخبي ورا رفوف المحل" />
      {step === 'cassette' && cassette && <Box data={cassette} act={act} />}
      {step === 'splice' && splice && <Splice pieces={splice.pieces} act={act} />}
      {step === 'deck' && deck && <Deck data={deck} act={act} />}
      {step === 'number' && dialled && <Dialled tones={dialled.tones} act={act} />}
      {meeting && (
        <>
          <p className="station-note">الشريط نضيف من أوله لآخره.</p>
          <ol className="transcript">
            {meeting.map((l) => (
              <li key={l.file}>
                <p>
                  <b>{l.who === 'mansour' ? 'منصور' : 'الصوت التاني'}:</b> {l.text}
                </p>
                {recording(l.file) && <audio className="intro-audio" controls src={recording(l.file)} aria-label={l.text} />}
              </li>
            ))}
          </ol>
          {briefing && (
            <figure className="voice">
              <figcaption>الرسالة اللي صحّتكم من النوم، بصوت الناظر:</figcaption>
              <audio className="intro-audio" controls src={briefing} aria-label="رسالة الناظر الأولى" />
            </figure>
          )}
          <div className="chapter-end">
            <p>خلصتوا الفصل التالت. تحت السجادة فيه باب في الأرض.</p>
            <button type="button" className="btn btn-primary" onClick={onNext}>
              انزلوا البدروم
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ShapeMark({ shape }: { shape: Shape }) {
  return (
    <svg className="shape" viewBox="0 0 24 24" role="img" aria-label={SHAPE_NAMES[shape]}>
      {shape === 'triangle' && <path d="M12 3 22 21H2Z" />}
      {shape === 'square' && <path d="M4 4H20V20H4Z" />}
      {shape === 'circle' && <circle cx="12" cy="12" r="9" />}
      {shape === 'cross' && <path d="M5 5 19 19M19 5 5 19" />}
    </svg>
  );
}

function Box({ data, act }: { data: NonNullable<BlackVaultView['cassette']>; act: Act }) {
  const [held, setHeld] = useState<string | null>(null);
  return (
    <>
      <div className="panel-row">
        <article className="journal index-card">
          <h3>كارت فهرسة</h3>
          {data.card.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </article>
        <ul className="legend" aria-label="العلامات المكتوبة على غطا الصندوق">
          {data.legend.map((l) => (
            <li key={l.shape}>
              <ShapeMark shape={l.shape} />
              {NAMES[l.who]}
            </li>
          ))}
        </ul>
      </div>
      <ul className="cassettes">
        {data.cassettes.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              className={held === c.id ? 'cassette cassette-held' : 'cassette'}
              aria-pressed={held === c.id}
              onClick={() => {
                sound.tick();
                setHeld(c.id);
              }}
            >
              <span className="cassette-label" dir="ltr">
                <b>{c.date}.95</b>
                <span>SIDE {c.side}</span>
                <ShapeMark shape={c.shape} />
              </span>
              <span className="reels" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-primary" disabled={!held} onClick={() => act({ type: 'cassette', id: held! })}>
        شغّلوا الشريط ده
      </button>
    </>
  );
}

function Splice({ pieces, act }: { pieces: TapePiece[]; act: Act }) {
  const [order, setOrder] = useState(() => pieces.map((p) => p.id));
  const [held, setHeld] = useState<string | null>(null);

  function tap(id: string) {
    sound.tick();
    if (!held) return setHeld(id);
    if (held !== id) setOrder((o) => o.map((x) => (x === held ? id : x === id ? held : x)));
    setHeld(null);
  }

  return (
    <>
      <p className="station-note">الشريط متقطّع سبع حتت. المسوا حتتين علشان تبدّلوهم، لحد ما الموجة تبقى خط واحد متوصل.</p>
      <ol className="splice" dir="ltr">
        {order.map((id, i) => {
          const p = pieces.find((x) => x.id === id)!;
          return (
            <li key={id}>
              <button
                type="button"
                className={held === id ? 'piece piece-held' : 'piece'}
                aria-pressed={held === id}
                aria-label={`الحتة رقم ${i + 1}: بتبدأ عند ${p.points[0]} وبتنتهي عند ${p.points[p.points.length - 1]}`}
                onClick={() => tap(id)}
              >
                <svg viewBox="0 0 60 100" preserveAspectRatio="none">
                  <polyline points={p.points.map((y, x) => `${(x * 60) / (p.points.length - 1)},${100 - y}`).join(' ')} />
                </svg>
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn btn-primary" onClick={() => act({ type: 'splice', order })}>
        الحموا الشريط
      </button>
    </>
  );
}

const wave = (hz: number) =>
  Array.from({ length: 201 }, (_, x) => `${x},${30 - Math.sin((x / 200) * 0.02 * hz * 2 * Math.PI) * 24}`).join(' ');

function Deck({ data, act }: { data: NonNullable<BlackVaultView['deck']>; act: Act }) {
  const [speed, setSpeed] = useState(1);
  const [reversed, setReversed] = useState(false);
  const [hiss, setHiss] = useState(5);
  const forward = reversed === data.reversed;
  const heard = data.headHz * speed;
  const noise = Math.abs(hiss - data.hiss);

  return (
    <section className="deck">
      <div className="screen scope" dir="ltr">
        <p className="screen-title">TUNING FORK · 440 Hz</p>
        <svg viewBox="0 0 200 60" aria-hidden="true">
          <polyline points={wave(440)} />
        </svg>
        <p className="screen-title">TAPE HEAD · {forward ? `${Math.round(heard)} Hz` : 'NO SIGNAL'}</p>
        <svg viewBox="0 0 200 60" aria-hidden="true">
          <polyline points={forward ? wave(heard) : '0,30 200,30'} />
        </svg>
        <p className="screen-title">NOISE</p>
        <meter min={0} max={8} value={noise} aria-label="مقياس الوشّ" />
      </div>

      <div className="controls" dir="ltr">
        <label>
          <span>
            SPEED <output dir="ltr">{speed.toFixed(2)}</output>
          </span>
          <input type="range" min={0.7} max={1.3} step={0.05} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
        </label>
        <label>
          <span>
            TONE <output>{hiss}</output>
          </span>
          <input type="range" min={0} max={10} step={1} value={hiss} onChange={(e) => setHiss(Number(e.target.value))} />
        </label>
        <button type="button" className="btn btn-ghost" aria-pressed={reversed} onClick={() => setReversed((v) => !v)}>
          DIRECTION: {reversed ? 'REVERSE' : 'FORWARD'}
        </button>
        <div className="book-controls">
          <button type="button" className="btn btn-ghost" onClick={() => tone([440], 1.2)}>
            الشوكة الرنانة
          </button>
          <button type="button" className="btn btn-ghost" disabled={!forward} onClick={() => tone([heard], 1.2)}>
            نغمة أول الشريط
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void playTape({ rate: speed / (440 / data.headHz), backwards: !forward, noise })}
          >
            شغّلوا الشريط
          </button>
        </div>
        {!hasRecordings && <p className="station-note" dir="rtl">تسجيل المقابلة لسه ما اتضافش؛ الشاشة كفاية للظبط.</p>}
        <button type="button" className="btn btn-primary" onClick={() => act({ type: 'deck', speed, reversed, hiss })}>
          ثبّتوا الإعدادات
        </button>
      </div>
    </section>
  );
}

const ROWS = [697, 770, 852, 941];
const COLUMNS = [1209, 1336, 1477];

function Dialled({ tones, act }: { tones: [number, number][]; act: Act }) {
  const [number, setNumber] = useState('');
  return (
    <section className="deck">
      <div className="screen" dir="ltr">
        <p className="screen-title">DIALLED TONES · Hz</p>
        <ol className="tones">
          {tones.map(([low, high], i) => (
            <li key={i}>
              <span>{high}</span>
              <span>{low}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => tones.forEach((t, i) => tone(t, 0.25, i * 0.4))}>
          PLAY
        </button>
      </div>
      <table className="chart" dir="ltr">
        <caption>TELEPHONE EXCHANGE · KEY FREQUENCIES</caption>
        <thead>
          <tr>
            <td />
            {COLUMNS.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r, y) => (
            <tr key={r}>
              <th scope="row">{r}</th>
              {COLUMNS.map((c, x) => (
                <td key={c}>{[...'123456789*0#'][y * 3 + x]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          act({ type: 'number', number });
        }}
      >
        <label htmlFor="account">رقم الحساب (7 أرقام)</label>
        <div className="answer-row" dir="ltr">
          <input
            id="account"
            className="field answer-field"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))}
          />
          <button type="submit" className="btn btn-primary" disabled={number.length !== 7}>
            ابعتوا
          </button>
        </div>
      </form>
    </section>
  );
}
