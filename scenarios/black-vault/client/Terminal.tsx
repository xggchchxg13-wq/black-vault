import { useEffect, useRef, useState, type FormEvent } from 'react';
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
            الناظر على الخط: "اقفلوا الجهاز. إنتوا مش فاهمين إنتوا بتفتحوا إيه."
          </p>
          <VoiceNote file="handler-interrupt" label="صوت من السماعة" />
        </>
      )}
      {view.terminal ? <Shell data={view.terminal} act={act} /> : view.login && <Login memo={view.login.memo} act={act} />}
    </div>
  );
}

function Login({ memo, act }: { memo: string[]; act: Act }) {
  const [password, setPassword] = useState('');
  return (
    <>
      <article className="journal" dir="ltr">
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
        <p>USER: WARRAQ</p>
        <label className="crt-line">
          PASSWORD:
          <input className="crt-input" autoComplete="off" spellCheck={false} maxLength={20} value={password} onChange={(e) => setPassword(e.target.value.toUpperCase())} />
        </label>
        <button type="submit" className="btn btn-primary btn-sm" disabled={!password}>
          LOGIN
        </button>
      </form>
    </>
  );
}

function run(command: string, data: Data, act: Act): string[] {
  const [verb = '', arg = ''] = command.trim().toUpperCase().split(/\s+/);
  if (verb === 'HELP') return ['ls   cat <file>   who   flag <reference>   kill <pid>'];
  if (verb === 'LS') return [[...data.files.map((f) => f.name), 'LEDGER.DAT'].join('   ')];
  if (verb === 'CAT') {
    if (arg === 'LEDGER.DAT') return ['REF       DATE       FROM              TO        EGP', ...data.ledger.map((t) => `${t.ref}   ${t.date}   ${t.from}   ${t.to}   ${t.amount}`)];
    return data.files.find((f) => f.name === arg)?.lines ?? ['FILE NOT FOUND'];
  }
  if (verb === 'WHO') {
    if (!data.sessions) return ['PID   USER     EXT', '--- no remote sessions ---'];
    return ['PID   USER       EXT   SINCE', ...data.sessions.map((s) => `${s.pid}   ${s.user.padEnd(8)}   ${s.ext}   ${s.since}`)];
  }
  if (verb === 'FLAG' && arg) {
    act({ type: 'flag', reference: arg });
    return [`FLAGGING ${arg}...`];
  }
  if (verb === 'KILL' && arg) {
    act({ type: 'kill', pid: arg });
    return [`KILL ${arg}...`];
  }
  return ['UNKNOWN COMMAND. TYPE help'];
}

function Shell({ data, act }: { data: Data; act: Act }) {
  const [lines, setLines] = useState<string[]>(['ACCESS GRANTED', 'TYPE help']);
  const [command, setCommand] = useState('');
  const out = useRef<HTMLPreElement>(null);
  useEffect(() => {
    out.current?.scrollTo(0, out.current.scrollHeight);
  }, [lines]);

  function exec(c: string) {
    sound.tick();
    // run() sends actions, so it stays outside the state updater, which React may call twice.
    const output = run(c, data, act);
    setLines((all) => [...all, `> ${c}`, ...output].slice(-80));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (command.trim()) exec(command);
    setCommand('');
  }

  return (
    <div className="crt" dir="ltr">
      <pre ref={out} className="crt-out" aria-live="polite" tabIndex={0}>
        {lines.join('\n')}
      </pre>
      <div className="book-controls">
        {['ls', 'cat README.TXT', 'cat NOTES.TXT', 'cat LEDGER.DAT', 'who'].map((c) => (
          <button key={c} type="button" className="btn btn-ghost btn-sm" onClick={() => exec(c)}>
            {c}
          </button>
        ))}
      </div>
      <form className="crt-line" onSubmit={submit}>
        <label htmlFor="cmd">&gt;</label>
        <input id="cmd" className="crt-input" autoComplete="off" spellCheck={false} maxLength={40} value={command} onChange={(e) => setCommand(e.target.value)} />
        <button type="submit" className="btn btn-primary btn-sm">
          ENTER
        </button>
      </form>
    </div>
  );
}
