import { useEffect, useRef, useState } from 'react';
import type { BlackVaultAction, BlackVaultView, NightCard, Owner, Trace } from '../shared.ts';
import { sound } from './sound.ts';
import clothArt from '../assets/cloth.webp';
import watchArt from '../assets/watch.webp';
import warehouseArt from '../assets/warehouse.webp';

const NAMES: Record<Owner, string> = { watchmaker: 'الساعاتي', chemist: 'الكيميائي', silent: 'الصامت', bookbinder: 'الورّاق' };

const TRACES: Record<Trace, string> = {
  oil: 'لمعة زيت رفيع حوالين الزراير',
  stain: 'بقعة صفرا ناشفة على الجسم',
  scratch: 'خدوش عميقة في كل ناحية',
  glue: 'صمغ ناشف لازق فيه وبر ورق',
};

// Recorded voice notes. Optional: a phone stays silent until its file exists.
const voices = import.meta.glob<string>('../assets/{watchmaker,chemist,bookbinder}.mp3', { eager: true, query: '?url', import: 'default' });

// Photos of the four handsets, one per trace. Optional: a drawn handset stands in until the file exists.
const photos = import.meta.glob<string>('../assets/phone-{oil,stain,scratch,glue}.jpg', { eager: true, query: '?url', import: 'default' });

function Voice({ who, autoPlay }: { who: Owner; autoPlay?: boolean }) {
  const src = voices[`../assets/${who}.mp3`];
  if (!src) return null;
  return (
    <figure className="voice">
      <figcaption>رسالة صوتية: {NAMES[who]}</figcaption>
      <audio className="intro-audio" controls autoPlay={autoPlay} src={src} aria-label={`رسالة صوتية من ${NAMES[who]}`} />
    </figure>
  );
}

type Act = (action: BlackVaultAction) => void;

export function Phones({ view, act, onNext }: { view: BlackVaultView; act: Act; onNext: () => void }) {
  const { phones, alarm, t9, tap, timeline, reveal } = view;
  const [picked, setPicked] = useState<Record<string, Owner>>({});
  if (!phones) return null;
  const tagging = view.step === 'tags';
  const open: Record<Owner, boolean> = {
    watchmaker: Boolean(alarm?.solved),
    chemist: Boolean(t9?.solved),
    silent: Boolean(tap?.solved),
    bookbinder: true,
  };

  return (
    <div className="desk">
      <ul className="phone-row" style={{ backgroundImage: `url(${clothArt})` }}>
        {phones.list.map((p, i) => (
          <li key={p.id} className="phone-slot">
            {photos[`../assets/phone-${p.trace}.jpg`] ? (
              <figure className="handset-photo">
                <img src={photos[`../assets/phone-${p.trace}.jpg`]} alt={`موبايل ${i + 1}: ${TRACES[p.trace]}`} />
                <figcaption dir="ltr">{p.owner ? (open[p.owner] ? 'OPEN' : 'LOCKED') : '?'}</figcaption>
              </figure>
            ) : (
              <div className={`handset trace-${p.trace}`} role="img" aria-label={`موبايل ${i + 1}: ${TRACES[p.trace]}`}>
                <span className="handset-screen" dir="ltr">
                  {p.owner ? (open[p.owner] ? 'OPEN' : 'LOCKED') : '?'}
                </span>
                <span className="handset-keys" />
                <span className="handset-trace" />
              </div>
            )}
            <p className="trace-text">{TRACES[p.trace]}</p>
            {p.owner ? (
              <p className="owner-name">{NAMES[p.owner]}</p>
            ) : (
              <select
                className="owner-pick"
                aria-label={`صاحب موبايل ${i + 1}`}
                value={picked[p.id] ?? ''}
                onChange={(e) => {
                  sound.tick();
                  setPicked((all) => ({ ...all, [p.id]: e.target.value as Owner }));
                }}
              >
                <option value="" disabled>
                  بتاع مين؟
                </option>
                {(Object.keys(NAMES) as Owner[]).map((o) => (
                  <option key={o} value={o}>
                    {NAMES[o]}
                  </option>
                ))}
              </select>
            )}
          </li>
        ))}
      </ul>

      {tagging && (
        <>
          <article className="journal">
            <h3>صفحة تانية من المذكرات</h3>
            {phones.journal.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </article>
          <button
            type="button"
            className="btn btn-primary"
            disabled={new Set(Object.values(picked)).size !== 4}
            onClick={() => act({ type: 'tags', owners: picked })}
          >
            علّقوا الأسامي
          </button>
        </>
      )}

      {view.step === 'alarm' && alarm && (
        <>
          <img className="scene" src={watchArt} alt="علبة ساعة جيب مفتوحة وأدوات ساعاتي على قماشة" />
          <Alarm data={alarm} act={act} />
        </>
      )}

      {view.step === 't9' && t9 && (
        <>
          <Voice who="watchmaker" autoPlay />
          <Keypad drafts={t9.drafts} act={act} />
        </>
      )}

      {view.step === 'tap' && tap && (
        <>
          <Voice who="chemist" autoPlay />
          <Silent data={tap} act={act} />
        </>
      )}

      {timeline && <img className="scene" src={warehouseArt} alt="مخزن في المينا بالليل، بابه مفتوح وعربية جاية من بعيد" />}
      {timeline && <Night cards={timeline.cards} solved={timeline.solved} act={act} />}

      {reveal && (
        <>
          <article className="draft">
            <p className="draft-label" dir="ltr">
              Unsent draft
            </p>
            <p className="draft-text">{reveal}</p>
          </article>
          <Voice who="bookbinder" autoPlay />
          <div className="chapter-end">
            <p>خلصتوا الفصل التاني.</p>
            <button type="button" className="btn btn-primary" onClick={onNext}>
              ورا الرف فيه حاجة. دوّروا.
            </button>
          </div>
        </>
      )}

      {(view.step === 'tap' || view.step === 'timeline' || view.step === 'cassette') && (
        <details className="replay">
          <summary>الرسايل الصوتية القديمة</summary>
          <Voice who="watchmaker" />
          {view.step !== 'tap' && <Voice who="chemist" />}
        </details>
      )}
    </div>
  );
}

function Alarm({ data, act }: { data: NonNullable<BlackVaultView['alarm']>; act: Act }) {
  const [pin, setPin] = useState('');
  return (
    <section className="panel-row">
      <svg
        className="watch"
        viewBox="0 0 200 220"
        role="img"
        aria-label={`ساعة جيب مكسورة. العقرب القصير على زاوية ${data.hourAngle} درجة، والطويل على ${data.minuteAngle} درجة`}
      >
        <circle className="watch-case" cx="100" cy="16" r="10" />
        <circle className="watch-case" cx="100" cy="120" r="94" />
        <circle className="watch-face" cx="100" cy="120" r="82" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) * Math.PI) / 6;
          return (
            <text key={i} className="watch-number" x={100 + Math.sin(a) * 68} y={120 - Math.cos(a) * 68}>
              {i + 1}
            </text>
          );
        })}
        <path className="watch-crack" d="M52 62 L86 100 L78 118 L110 150 L104 172 L132 196 M86 100 L120 88 L150 94" />
        <line className="watch-hour" x1="100" y1="120" x2="100" y2="78" transform={`rotate(${data.hourAngle} 100 120)`} />
        <line className="watch-minute" x1="100" y1="120" x2="100" y2="54" transform={`rotate(${data.minuteAngle} 100 120)`} />
        <circle className="watch-pin" cx="100" cy="120" r="5" />
      </svg>
      <div className="screen" dir="ltr">
        <p className="screen-title">ALARMS</p>
        <ul className="alarm-list">
          {data.alarms.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          act({ type: 'pin', pin });
        }}
      >
        <p>ورقة لازقة على موبايل الساعاتي: "الوقت اللي وقفت فيه".</p>
        <label htmlFor="pin">PIN من 4 أرقام</label>
        <div className="answer-row" dir="ltr">
          <input
            id="pin"
            className="field answer-field"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          />
          <button type="submit" className="btn btn-primary" disabled={pin.length !== 4}>
            افتحوا
          </button>
        </div>
      </form>
    </section>
  );
}

const PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
const LETTERS: Record<string, string> = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' };

/** A working multi-tap keypad: repeat a key within a second to cycle its letters. */
function Keypad({ drafts, act }: { drafts: NonNullable<BlackVaultView['t9']>['drafts']; act: Act }) {
  const [text, setText] = useState('');
  const [live, setLive] = useState<{ key: string; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function press(key: string) {
    const letters = LETTERS[key];
    if (!letters) return;
    sound.tick();
    clearTimeout(timer.current);
    const again = live?.key === key;
    const n = again ? (live.n + 1) % letters.length : 0;
    setText((t) => ((again ? t.slice(0, -1) : t) + letters[n]).slice(0, 12));
    setLive({ key, n });
    timer.current = setTimeout(() => setLive(null), 1000);
  }

  return (
    <section className="panel-row">
      <div className="screen" dir="ltr">
        <p className="screen-title">DRAFTS</p>
        {drafts.map((d) => (
          <div key={d.title}>
            <p className="screen-title">{d.title}</p>
            <p className="keys">
              {d.keys.split(' ').map((g, i) => (
                <span key={i}>{g}</span>
              ))}
            </p>
          </div>
        ))}
      </div>
      <div className="pad-side" dir="ltr">
        <output className={live ? 'pad-out pad-live' : 'pad-out'}>{text}</output>
        <div className="pad">
          {PAD.map((k) => (
            <button key={k} type="button" className="pad-key" disabled={!LETTERS[k]} onClick={() => press(k)}>
              <b>{k}</b>
              <small>{LETTERS[k]}</small>
            </button>
          ))}
        </div>
        <div className="answer-row">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setText((t) => t.slice(0, -1));
              setLive(null);
            }}
          >
            امسح
          </button>
          <button type="button" className="btn btn-primary" disabled={!text} onClick={() => act({ type: 't9', word: text })}>
            افتحوا البريد الصوتي
          </button>
        </div>
      </div>
    </section>
  );
}

const SIDES = {
  front: { next: 'back', button: 'اقلبوا الموبايل' },
  back: { next: 'inside', button: 'افتحوا الغطا' },
  inside: { next: 'front', button: 'ارجعوا للشاشة' },
} as const;

function Silent({ data, act }: { data: NonNullable<BlackVaultView['tap']>; act: Act }) {
  const [side, setSide] = useState<keyof typeof SIDES>('front');
  const [word, setWord] = useState('');
  return (
    <section className="panel-row">
      <div className="screen" dir="ltr">
        {side === 'front' && (
          <>
            <p className="screen-title">CALL LOG · top to bottom</p>
            <ol className="calls">
              {data.calls.map((n, i) => (
                <li key={i} aria-label={`${n} missed calls`}>
                  <span className="rings">
                    {Array.from({ length: n }, (_, k) => (
                      <span key={k} className="ring" />
                    ))}
                  </span>
                  missed
                </li>
              ))}
            </ol>
          </>
        )}
        {side === 'back' && <p className="cover">BATTERY COVER</p>}
        {side === 'inside' && (
          <div className="grid5" role="img" aria-label={`مربع حروف 5 في 5 مخربش جوه الغطا: ${data.grid.match(/.{5}/g)!.join('، ')}`}>
            <span />
            {[1, 2, 3, 4, 5].map((n) => (
              <b key={n}>{n}</b>
            ))}
            {[...data.grid].map((c, i) => (
              <span key={c} className="grid5-cell">
                {i % 5 === 0 && <b className="grid5-row">{i / 5 + 1}</b>}
                {c === 'C' ? 'C/K' : c}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="pad-side">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            sound.tick();
            setSide(SIDES[side].next);
          }}
        >
          {SIDES[side].button}
        </button>
        <form
          className="answer"
          onSubmit={(e) => {
            e.preventDefault();
            act({ type: 'tap', word });
          }}
        >
          <label htmlFor="tap">كلمة سر الصامت</label>
          <div className="answer-row" dir="ltr">
            <input
              id="tap"
              className="field answer-field"
              autoComplete="off"
              maxLength={12}
              value={word}
              onChange={(e) => setWord(e.target.value.toUpperCase())}
            />
            <button type="submit" className="btn btn-primary" disabled={!word}>
              افتحوا
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function Night({ cards, solved, act }: { cards: NightCard[]; solved: boolean; act: Act }) {
  const [order, setOrder] = useState(() => cards.map((c) => c.id));
  const list = solved ? cards : order.map((id) => cards.find((c) => c.id === id)!);

  function move(i: number, by: number) {
    sound.tick();
    setOrder((o) => {
      const next = [...o];
      [next[i], next[i + by]] = [next[i + by]!, next[i]!];
      return next;
    });
  }

  return (
    <section className="night">
      <p className="station-note">
        {solved ? 'ليلة المخزن، بالترتيب اللي حصلت بيه.' : 'رتّبوا ليلة المخزن من الأول للآخر. الأوقات زي ما كل موبايل كاتبها.'}
      </p>
      <ol className="night-list">
        {list.map((c, i) => (
          <li key={c.id} className="night-card">
            <time dir="ltr">{c.time}</time>
            <p>
              <b>{NAMES[c.from]}:</b> {c.text}
            </p>
            {!solved && (
              <span className="night-moves">
                <button type="button" className="lock-btn" disabled={i === 0} aria-label={`قدّموا رسالة ${c.time}`} onClick={() => move(i, -1)}>
                  ▲
                </button>
                <button
                  type="button"
                  className="lock-btn"
                  disabled={i === list.length - 1}
                  aria-label={`أخّروا رسالة ${c.time}`}
                  onClick={() => move(i, 1)}
                >
                  ▼
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {!solved && (
        <button type="button" className="btn btn-primary" onClick={() => act({ type: 'timeline', order })}>
          ده اللي حصل
        </button>
      )}
    </section>
  );
}
