import { useRef, useState, type FormEvent, type PointerEvent } from 'react';
import type { BlackVaultView } from '../shared.ts';
import { sound } from './sound.ts';
import workbench from '../assets/workbench.webp';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const STEP = 360 / 26;
const mod = (n: number) => ((n % 26) + 26) % 26;

function polar(radius: number, index: number) {
  const a = ((index * STEP - 90) * Math.PI) / 180;
  return { x: 200 + radius * Math.cos(a), y: 200 + radius * Math.sin(a) };
}

function Letters({ radius, className }: { radius: number; className: string }) {
  return (
    <>
      {[...ALPHABET].map((letter, i) => {
        const p = polar(radius, i);
        return (
          <text key={letter} className={className} x={p.x} y={p.y} transform={`rotate(${i * STEP} ${p.x} ${p.y})`}>
            {letter}
          </text>
        );
      })}
    </>
  );
}

function Scratch({ radius, index }: { radius: number; index: number }) {
  const p = polar(radius, index);
  return (
    <path
      className="wheel-scratch"
      d="M-7 -2 L6 3 M-5 3 L4 -3"
      transform={`translate(${p.x} ${p.y}) rotate(${index * STEP})`}
    />
  );
}

function Wheel({ scratch }: { scratch: { outer: string; inner: string } }) {
  const [turn, setTurn] = useState(0);
  const drag = useRef<{ angle: number; turn: number } | null>(null);

  const angleOf = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) * 180) / Math.PI;
  };

  function rotate(next: number) {
    setTurn((prev) => {
      if (mod(next) !== prev) sound.tick();
      return mod(next);
    });
  }

  function move(e: PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    let delta = angleOf(e) - drag.current.angle;
    delta = ((delta + 540) % 360) - 180;
    rotate(drag.current.turn - Math.round(delta / STEP));
  }

  return (
    <div className="wheel">
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label={`عجلة التشفير. تحت حرف A دلوقتي حرف ${ALPHABET[turn]}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { angle: angleOf(e), turn };
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <circle className="wheel-outer" cx="200" cy="200" r="196" />
        <Letters radius={170} className="wheel-letter" />
        <Scratch radius={189} index={ALPHABET.indexOf(scratch.outer)} />
        <g className="wheel-ring" style={{ transform: `rotate(${-turn * STEP}deg)` }}>
          <circle className="wheel-inner" cx="200" cy="200" r="148" />
          <Letters radius={126} className="wheel-letter wheel-letter-inner" />
          <Scratch radius={106} index={ALPHABET.indexOf(scratch.inner)} />
        </g>
        <circle className="wheel-hub" cx="200" cy="200" r="88" />
        <path className="wheel-pointer" d="M200 98 L191 118 L209 118 Z" />
      </svg>
      <div className="wheel-buttons">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => rotate(turn - 1)}>
          لفّة شمال
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => rotate(turn + 1)}>
          لفّة يمين
        </button>
      </div>
    </div>
  );
}

export function CipherBench(props: { cipher: BlackVaultView['cipher']; onSubmit: (word: string) => void }) {
  const { cipher, onSubmit } = props;
  const [word, setWord] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    if (word.trim()) onSubmit(word);
  }

  return (
    <div className="station station-bench">
      <img className="station-bg" src={workbench} alt="" />
      <div className="bench-layout">
        <div className="bench-card-side">
          <p className="typed-card" dir="ltr">
            {cipher.card}
          </p>
          {cipher.solved ? (
            <p className="station-note">الكارت اتحل.</p>
          ) : (
            <form className="answer" onSubmit={submit}>
              <label htmlFor="cipher-word">آخر كلمة في الرسالة</label>
              <div className="answer-row">
                <input
                  id="cipher-word"
                  className="field answer-field"
                  dir="ltr"
                  autoComplete="off"
                  spellCheck={false}
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={!word.trim()}>
                  جرّب
                </button>
              </div>
            </form>
          )}
        </div>
        <Wheel scratch={cipher.scratch} />
      </div>
    </div>
  );
}
