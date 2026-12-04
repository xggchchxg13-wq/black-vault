import { useEffect, useRef, useState } from 'react';
import type { PagerMessage } from '@bv/engine';
import { formatClock } from '../lib/format.ts';

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.18].forEach((at) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      gain.gain.value = 0.05;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.1);
    });
    setTimeout(() => ctx.close(), 600);
  } catch {
    /* no audio */
  }
}

/** The team's channel for story messages and host hints. */
export function Pager({ messages }: { messages: PagerMessage[] }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const count = useRef(messages.length);
  const latest = messages[messages.length - 1];

  useEffect(() => {
    if (messages.length > count.current) beep();
    count.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    if (open) setSeen(messages.length);
  }, [open, messages.length]);

  if (!latest) return null;
  const unread = messages.length - seen;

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
