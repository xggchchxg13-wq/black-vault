import { useCallback, useEffect, useRef, useState } from 'react';
import type { BlackVaultAction, BlackVaultView, Point, Shape } from '../shared.ts';
import { Scene } from './media.tsx';
import { sound } from './sound.ts';

const MOVES = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
type Move = keyof typeof MOVES;
const BACK: Record<Move, Move> = { U: 'D', D: 'U', L: 'R', R: 'L' };
const KEYS: Record<string, Move> = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' };
const SIGHT = 2.6;

type Data = NonNullable<BlackVaultView['basement']>;
type Act = (action: BlackVaultAction) => void;

const near = (a: Point, b: Point, within: number) => Math.hypot(a.x - b.x, a.y - b.y) <= within;

export function Basement({ view, act }: { view: BlackVaultView; act: Act }) {
  const data = view.basement!;
  return (
    <div className="desk">
      <Scene name="basement" alt="سلم نازل على بدروم قديم بممرات ضيقة" />
      {view.step === 'power' && view.fuses ? <Fuses start={view.fuses.switches} act={act} /> : <Level data={data} step={view.step} act={act} />}
    </div>
  );
}

function Level({ data, step, act }: { data: Data; step: BlackVaultView['step']; act: Act }) {
  const [at, setAt] = useState<Point>(data.pos);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [reading, setReading] = useState<number | null>(null);
  const path = useRef('');
  const here = useRef<Point>(data.pos);

  const light = useCallback(
    (p: Point) =>
      setSeen((old) => {
        const next = new Set(old);
        data.map.forEach((row, y) => [...row].forEach((_, x) => near(p, { x, y }, SIGHT) && next.add(`${x},${y}`)));
        return next;
      }),
    [data.map],
  );
  useEffect(() => light(here.current), [light]);

  const step1 = useCallback(
    (m: Move) => {
      const [dx, dy] = MOVES[m];
      const next = { x: here.current.x + dx, y: here.current.y + dy };
      if (data.map[next.y]?.[next.x] !== '.') return;
      here.current = next;
      // Walking straight back cancels the last move, so the path stays short.
      path.current = path.current.endsWith(BACK[m]) ? path.current.slice(0, -1) : path.current + m;
      setAt(next);
      light(next);
      const page = data.spots.findIndex((s) => !s.page && s.x === next.x && s.y === next.y);
      if (page >= 0) {
        act({ type: 'pickup', page, path: path.current });
        path.current = '';
        setReading(page);
      }
    },
    [act, data, light],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const m = KEYS[e.key];
      if (!m || (e.target as HTMLElement).tagName === 'INPUT') return;
      e.preventDefault();
      step1(m);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step1]);

  const found = data.spots.flatMap((s, i) => (s.page ? [{ i, page: s.page }] : []));
  const atDoor = near(at, data.door, 1);
  const open = reading !== null ? data.spots[reading]?.page : null;

  return (
    <>
      <p className="station-note">
        {step === 'pages' ? 'اتمشّوا بالأسهم ودوّروا على الورق.' : 'دوّروا على الباب الحديد، وبصّوا على علامات الطباشير.'}
      </p>
      <div className="level">
        <svg
          className="maze"
          viewBox={`0 0 ${data.map[0]!.length} ${data.map.length}`}
          role="img"
          aria-label={`خريطة البدروم. إنتو في العمود ${at.x} والصف ${at.y}.`}
          direction="ltr"
        >
          {data.map.flatMap((row, y) =>
            [...row].map((c, x) =>
              seen.has(`${x},${y}`) ? (
                <rect
                  key={`${x},${y}`}
                  className={`${c === '#' ? 'wall' : 'floor'}${near(at, { x, y }, SIGHT) ? '' : ' dim'}`}
                  x={x}
                  y={y}
                  width="1.02"
                  height="1.02"
                />
              ) : null,
            ),
          )}
          {data.spots.map(
            (s, i) =>
              !s.page && seen.has(`${s.x},${s.y}`) && <rect key={i} className="paper-item" x={s.x + 0.28} y={s.y + 0.2} width="0.44" height="0.6" />,
          )}
          {seen.has(`${data.door.x},${data.door.y}`) && (
            <rect className="door" x={data.door.x + 0.15} y={data.door.y + 0.05} width="0.7" height="0.9" />
          )}
          {data.plaques.map(
            (p) =>
              seen.has(`${p.x},${p.y}`) && (
                <g key={p.shape} className="chalk" transform={`translate(${p.x} ${p.y})`}>
                  <Glyph shape={p.shape} />
                  {near(at, p, 1.1) &&
                    Array.from({ length: p.count }, (_, i) => <path key={i} d={`M${0.08 + i * 0.1} 0.62V0.94`} />)}
                </g>
              ),
          )}
          <circle className="walker" cx={at.x + 0.5} cy={at.y + 0.5} r="0.26" />
        </svg>
        <div className="dpad" dir="ltr">
          {(['U', 'L', 'R', 'D'] as const).map((m) => (
            <button key={m} type="button" className={`lock-btn dpad-${m}`} aria-label={{ U: 'فوق', D: 'تحت', L: 'شمال', R: 'يمين' }[m]} onClick={() => step1(m)}>
              {{ U: '▲', D: '▼', L: '◀', R: '▶' }[m]}
            </button>
          ))}
        </div>
      </div>

      {open && (
        <article className="journal">
          <h3>{open[0]}</h3>
          <p>{open[1]}</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setReading(null)}>
            حطّوها في الجيب
          </button>
        </article>
      )}
      {found.length > 0 && (
        <div className="book-controls">
          {found.map((f) => (
            <button key={f.i} type="button" className="btn btn-ghost btn-sm" onClick={() => setReading(f.i)}>
              {f.page[0]}
            </button>
          ))}
        </div>
      )}
      {step === 'door' && atDoor && <Door act={act} />}
    </>
  );
}

function Glyph({ shape }: { shape: Shape }) {
  if (shape === 'circle') return <circle cx="0.5" cy="0.32" r="0.2" />;
  const d = { triangle: 'M0.5 0.1 0.72 0.52H0.28Z', square: 'M0.3 0.12H0.7V0.52H0.3Z', cross: 'M0.3 0.12 0.7 0.52M0.7 0.12 0.3 0.52' }[shape];
  return <path d={d} />;
}

function Door({ act }: { act: Act }) {
  const [code, setCode] = useState('');
  return (
    <form
      className="answer"
      onSubmit={(e) => {
        e.preventDefault();
        act({ type: 'door', code });
      }}
    >
      <label htmlFor="door">باب حديد بأربع أرقام</label>
      <div className="answer-row" dir="ltr">
        <input id="door" className="field answer-field" inputMode="numeric" autoComplete="off" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
        <button type="submit" className="btn btn-primary" disabled={code.length !== 4}>
          افتحوا الباب
        </button>
      </div>
    </form>
  );
}

function Fuses({ start, act }: { start: boolean[]; act: Act }) {
  const [presses, setPresses] = useState(() => start.map(() => false));
  const now = start.map((v, i) => v !== presses[i]);
  const lit = now.map((_, i) => [i - 1, i, i + 1].filter((j) => now[j]).length % 2 === 1);
  return (
    <section className="night">
      <p className="station-note">لوحة كهربا قديمة. كل مفتاح بيأثر على أكتر من لمبة. نوّروا الستة.</p>
      <ol className="fuses" dir="ltr">
        {presses.map((p, i) => (
          <li key={i}>
            <span className={lit[i] ? 'lamp lamp-on' : 'lamp'} role="img" aria-label={`اللمبة ${i + 1} ${lit[i] ? 'منورة' : 'مطفية'}`} />
            <button
              type="button"
              className="lock-btn fuse"
              aria-pressed={now[i]}
              aria-label={`المفتاح ${i + 1}`}
              onClick={() => {
                sound.tick();
                setPresses((all) => all.map((v, j) => (j === i ? !v : v)));
              }}
            >
              {now[i] ? '▲' : '▼'}
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-primary" onClick={() => act({ type: 'power', presses })}>
        وصّلوا السكينة
      </button>
    </section>
  );
}
