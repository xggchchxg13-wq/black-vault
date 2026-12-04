import { useState } from 'react';
import type { BlackVaultAction, BlackVaultView } from '../shared.ts';
import { Scene, VoiceNote } from './media.tsx';
import { sound } from './sound.ts';

type Act = (action: BlackVaultAction) => void;

export function Finale({ view, act }: { view: BlackVaultView; act: Act }) {
  if (view.ending) return <Ending data={view.ending} />;
  if (view.vault) {
    return (
      <div className="desk">
        <Scene name="vault" alt="خزنة حديد سودا في آخر المخبأ" />
        {view.vault.open ? <Choice act={act} /> : <Vault riddle={view.vault.riddle} act={act} />}
      </div>
    );
  }
  return (
    <div className="desk">
      <Scene name="board" alt="لوحة تحقيق عليها صور وورق وخيوط حمرا" />
      {view.board && <Board data={view.board} act={act} />}
    </div>
  );
}

function Board({ data, act }: { data: NonNullable<BlackVaultView['board']>; act: Act }) {
  const [links, setLinks] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string | null>(null);
  const used = new Set(Object.values(links));

  return (
    <>
      <p className="station-note">المسوا دليل، وبعدين المسوا الاتهام اللي بيثبته.</p>
      <ul className="evidence">
        {data.evidence.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              className={`clue${held === e.id ? ' clue-held' : ''}${used.has(e.id) ? ' clue-used' : ''}`}
              aria-pressed={held === e.id}
              onClick={() => {
                sound.tick();
                setHeld(e.id);
              }}
              dir="auto"
            >
              <b>{e.kind}</b>
              <span>{e.text}</span>
            </button>
          </li>
        ))}
      </ul>
      <ol className="claims">
        {data.claims.map((c) => {
          const card = data.evidence.find((e) => e.id === links[c.id]);
          return (
            <li key={c.id}>
              <button
                type="button"
                className="claim"
                onClick={() => {
                  sound.tick();
                  setLinks((all) => {
                    const next = Object.fromEntries(Object.entries(all).filter(([claim, id]) => claim !== c.id && id !== held));
                    return held ? { ...next, [c.id]: held } : next;
                  });
                  setHeld(null);
                }}
              >
                <b>{c.text}</b>
                <span dir="auto">{card ? card.text : 'من غير دليل'}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn btn-primary" disabled={used.size !== data.claims.length} onClick={() => act({ type: 'board', links })}>
        القضية كده كاملة
      </button>
    </>
  );
}

function Vault({ riddle, act }: { riddle: string[]; act: Act }) {
  const [wheels, setWheels] = useState([0, 0, 0, 0, 0, 0]);
  const spin = (w: number, by: number) => {
    sound.tick();
    setWheels((all) => all.map((v, i) => (i === w ? (v + by + 10) % 10 : v)));
  };
  return (
    <>
      <article className="journal">
        <h3>محفورة على باب الخزنة</h3>
        {riddle.map((l, i) => (
          <p key={l}>
            {i + 1}. {l}
          </p>
        ))}
      </article>
      <div className="lock vault-lock" dir="ltr">
        {wheels.map((v, w) => (
          <div key={w} className="lock-wheel">
            <button type="button" className="lock-btn" aria-label={`العجلة ${w + 1}: زوّدوا`} onClick={() => spin(w, 1)}>
              ▲
            </button>
            <output className="lock-letter" aria-label={`العجلة ${w + 1}`}>
              {v}
            </output>
            <button type="button" className="lock-btn" aria-label={`العجلة ${w + 1}: قلّلوا`} onClick={() => spin(w, -1)}>
              ▼
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="btn btn-primary" onClick={() => act({ type: 'vault', code: wheels.join('') })}>
        لفّوا المقبض
      </button>
    </>
  );
}

function Choice({ act }: { act: Act }) {
  const [to, setTo] = useState<'handler' | 'director' | null>(null);
  const names = { handler: 'الناظر', director: 'مدير الأرشيف' };
  return (
    <section className="night">
      <p className="station-note">
        جوه الخزنة: الشريط الأصلي، وصور الحوالات، وقايمة بأسماء كل العملا. وجنبها فاكس متوصل. الساعة ٥:٤٧. هتبعتوها لمين؟
      </p>
      <div className="book-controls">
        {(['handler', 'director'] as const).map((k) => (
          <button key={k} type="button" className="btn btn-ghost choice" aria-pressed={to === k} onClick={() => setTo(k)}>
            فاكس {names[k]}
          </button>
        ))}
      </div>
      {to && (
        <button type="button" className="btn btn-primary" onClick={() => act({ type: 'send', to })}>
          ابعتوا لـ{names[to]}، ومفيش رجوع
        </button>
      )}
    </section>
  );
}

function Ending({ data }: { data: NonNullable<BlackVaultView['ending']> }) {
  const good = data.to === 'director';
  return (
    <div className="desk">
      <Scene name={good ? 'ending-true' : 'ending-dark'} alt={good ? 'فجر على القاهرة' : 'مكتب فاضي ومروحة شغالة في الضلمة'} />
      <section className={good ? 'ending' : 'ending ending-dark'}>
        <h2>{good ? 'الخزنة اتفتحت للي يستاهل.' : 'سلّمتوا المفتاح للخاين.'}</h2>
        {data.lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <VoiceNote file={good ? 'director-end' : 'handler-dark'} label={good ? 'مكالمة من مدير الأرشيف' : 'رسالة من الناظر'} />
      {good && <VoiceNote file="bookbinder-end" label="رسالة سابها الورّاق" auto={false} />}
    </div>
  );
}
