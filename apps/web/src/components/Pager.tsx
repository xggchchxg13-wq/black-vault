import { useEffect, useRef, useState } from 'react';
import type { PagerMessage } from '@bv/engine';
import { formatClock } from '../lib/format.ts';

type Kind = 'phone' | 'telegram' | undefined;

// [start second, pitch, length]: pager buzz, phone chime, telegraph sounder
const TONES = {
  pager: [[0, 2350, 0.1], [0.18, 2350, 0.1]],
  phone: [[0, 880, 0.1], [0.12, 1320, 0.1]],
  telegram: [[0, 620, 0.05], [0.1, 620, 0.05], [0.2, 620, 0.16], [0.44, 620, 0.05]],
};

function beep(kind: Kind) {
  try {
    const ctx = new AudioContext();
    TONES[kind ?? 'pager'].forEach(([at, hz, len]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'phone' ? 'sine' : 'square';
      osc.frequency.value = hz!;
      gain.gain.value = 0.05;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at!);
      osc.stop(ctx.currentTime + at! + len!);
    });
    setTimeout(() => ctx.close(), 600);
  } catch {
    /* no audio */
  }
}

/** Story messages that open with "name: ..." show that name as the sender. */
function sender(m: PagerMessage) {
  if (m.from === 'hint') return { who: 'تلميح', text: m.text };
  const named = /^([^:«»]{2,30}):\s+([\s\S]+)$/.exec(m.text);
  return named ? { who: named[1]!, text: named[2]! } : { who: 'غرفة العمليات', text: m.text };
}

/** The team's channel for story messages and host hints. */
export function Pager({ messages, kind }: { messages: PagerMessage[]; kind?: Kind }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const count = useRef(messages.length);
  const latest = messages[messages.length - 1];

  useEffect(() => {
    if (messages.length > count.current) beep(kind);
    count.current = messages.length;
  }, [messages.length, kind]);

  useEffect(() => {
    if (open) setSeen(messages.length);
  }, [open, messages.length]);

  if (!latest) return null;
  const unread = messages.length - seen;

  if (kind)
    return (
      <aside className={`pager is-thread is-${kind}`}>
        {open && (
          <ol className="pager-log" aria-label="كل الرسايل">
            {[...messages].reverse().map((m) => (
              <li key={m.id} className={m.from === 'hint' ? 'is-hint' : ''}>
                <strong>{sender(m).who}</strong>
                <p>{sender(m).text}</p>
                <span className="mono">{formatClock(m.atMs)}</span>
              </li>
            ))}
          </ol>
        )}
        <button type="button" className={unread > 0 ? 'pager-device pager-new' : 'pager-device'} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="pager-head">
            <span className="phone-app">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={kind === 'phone' ? 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z' : 'M3 5h18v14H3Zm2 2v1l7 5 7-5V7l-7 5Z'} />
              </svg>
              {kind === 'phone' ? 'الموبايل · رسايل' : 'مصلحة التلغرافات · برقية'}
            </span>
            {unread > 0 && <span className="pager-count">{unread} جديدة</span>}
          </span>
          <span className="phone-preview" role="status">
            <strong>{sender(latest).who}</strong>
            <span>{sender(latest).text}</span>
          </span>
        </button>
      </aside>
    );

  return (
    <aside className="pager">
      {open && (
        <ol className="pager-log" aria-label="كل الرسايل">
          {[...messages].reverse().map((m) => (
            <li key={m.id} className={m.from === 'hint' ? 'is-hint' : ''}>
              <span className="mono">{formatClock(m.atMs)}</span>
              <p>{m.text}</p>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        className={unread > 0 ? 'pager-device pager-new' : 'pager-device'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="pager-head">
          البيجر
          {unread > 0 && <span className="pager-count">{unread} جديدة</span>}
        </span>
        <span className="pager-screen" role="status">
          {latest.from === 'hint' ? `تلميح: ${latest.text}` : latest.text}
        </span>
      </button>
    </aside>
  );
}
