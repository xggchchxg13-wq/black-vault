import { useState } from 'react';
import type { BlackVaultAction, BlackVaultView } from '../shared.ts';
import { Scene, VoiceNote } from './media.tsx';
import { sound } from './sound.ts';

type Act = (action: BlackVaultAction) => void;
type Data = NonNullable<BlackVaultView['terminal']>;

export function Terminal({ view, act }: { view: BlackVaultView; act: Act }) {
  return (
    <div className="desk">
      <Scene name="terminal" alt="كمبيوتر قديم بشاشة خضرا على مكتب في المخبأ" />
      {view.step === 'trace' && (
        <>
          <p className="intrusion" role="alert">
            القائد على الخط: "اقفلوا الجهاز. إنتوا مش فاهمين إنتوا بتفتحوا إيه."
          </p>
          <VoiceNote file="handler-interrupt" label="صوت من السماعة" />
          <ShutDown act={act} />
        </>
      )}
      {view.terminal ? <Shell data={view.terminal} act={act} /> : view.login && <Login memo={view.login.memo} act={act} />}
    </div>
  );
}

/** Obeying the Handler. Asks twice; it costs the team five minutes. */
function ShutDown({ act }: { act: Act }) {
  const [asked, setAsked] = useState(false);
  return (
    <div className="book-controls">
      <button type="button" className="btn btn-ghost" aria-expanded={asked} onClick={() => setAsked(!asked)}>
        {asked ? 'لأ، سيبوه شغال' : 'اسمعوا كلامه'}
      </button>
      {asked && (
        <button type="button" className="btn btn-primary" data-device="computer" onClick={() => { act({ type: 'obey' }); setAsked(false); }}>
          اقفلوا الجهاز
        </button>
      )}
    </div>
  );
}

function Login({ memo, act }: { memo: string[]; act: Act }) {
  const [password, setPassword] = useState('');
  return (
    <>
      <article className="journal">
        {memo.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </article>
      <form
        className="crt"
        dir="ltr"
        onSubmit={(e) => {
          e.preventDefault();
          act({ type: 'login', password });
        }}
      >
        <p>ARCHIVE REMOTE NODE 3</p>
        <p className="crt-ar" dir="rtl">المستخدم: الورّاق</p>
        <label className="crt-line">
          <span className="crt-ar">كلمة السر</span>
          <input className="crt-input" autoComplete="off" spellCheck={false} maxLength={20} value={password} onChange={(e) => setPassword(e.target.value.toUpperCase())} />
        </label>
        <button type="submit" className="btn btn-primary btn-sm crt-ar" data-device="computer" disabled={!password}>
          دخول
        </button>
      </form>
    </>
  );
}

const SPEAKER = { mansour: 'منصور', handler: 'القائد' } as const;

function Shell({ data, act }: { data: Data; act: Act }) {
  const tracing = data.sessions !== null;
  return (
    <>
      <article className="journal brief">
        <h3>المطلوب دلوقتي</h3>
        <p className="brief-task">{tracing ? 'اقطعوا جلسة اللي داخل على الجهاز معاكم.' : 'علّموا الحوالة اللي راحت لحساب الراجل.'}</p>
        <dl className="brief-facts">
          <dt>رقم الحساب اللي اتطلب في الشريط</dt>
          <dd>
            <bdi>{data.known.account}</bdi>
          </dd>
          {!tracing && (
            <>
              <dt>تاريخ الشريط</dt>
              <dd>
                <bdi>{data.known.tape}</bdi>
              </dd>
            </>
          )}
        </dl>
        {!tracing && (
          <>
            <p className="brief-heard-title">من الشريط</p>
            <ul className="brief-heard">
              {(data.heard ?? []).map((l) => (
                <li key={l.text}>
                  <b>{SPEAKER[l.who]}:</b> «{l.text}»
                </li>
              ))}
            </ul>
          </>
        )}
      </article>
      {tracing && data.note && (
        <article className="journal note-taped">
          <h3>ورقة لازقة على الشاشة، بخط الورّاق</h3>
          {data.note.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </article>
      )}
      {data.sessions ? (
        <Picker
          key="sessions"
          title="الأجهزة اللي داخلة دلوقتي"
          head={['رقم الجلسة', 'المستخدم', 'التحويلة', 'من الساعة']}
          rows={data.sessions.map((s) => [s.pid, s.user, s.ext, s.since])}
          button="اقطعوا الجلسة"
          onPick={(pid) => act({ type: 'kill', pid })}
        />
      ) : (
        <Picker
          key="ledger"
          title="دفتر حوالات شركة منصور"
          head={['رقم الحوالة', 'التاريخ', 'لحساب', 'المبلغ (جنيه)']}
          rows={data.ledger.map((t) => [t.ref, t.date, t.to, String(t.amount)])}
          button="علّموا الحوالة"
          onPick={(reference) => act({ type: 'flag', reference })}
        />
      )}
    </>
  );
}

/** A table on the green screen: tap a row, then confirm. The first column identifies the row. */
function Picker(props: { title: string; head: string[]; rows: string[][]; button: string; onPick: (id: string) => void }) {
  const [held, setHeld] = useState<string | null>(null);
  return (
    <>
      <div className="crt" dir="ltr">
        <p className="crt-ar crt-title" dir="rtl">{props.title}</p>
        <p className="crt-row crt-head" aria-hidden="true">
          {props.head.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </p>
        {props.rows.map((cells) => (
          <button
            key={cells[0]}
            type="button"
            className="crt-row crt-pick"
            aria-pressed={held === cells[0]}
            aria-label={props.head.map((h, i) => `${h} ${cells[i]}`).join(', ')}
            onClick={() => {
              sound.tick();
              setHeld(cells[0]!);
            }}
          >
            {cells.map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-primary" data-device="computer" disabled={!held} onClick={() => props.onPick(held!)}>
        {props.button}
      </button>
    </>
  );
}
