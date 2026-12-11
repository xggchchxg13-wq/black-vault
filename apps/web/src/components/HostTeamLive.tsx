import { useState, type FormEvent } from 'react';
import type { TeamMonitor } from '@bv/engine';
import { formatClock } from '../lib/format.ts';
import { errorText, request } from '../lib/socket.ts';

/** After this long on one step, the host's view flags the team as probably stuck. */
const STUCK_MS = 6 * 60 * 1000;

export function HostTeamLive({ data, elapsed }: { data: TeamMonitor | undefined; elapsed: number }) {
  const [custom, setCustom] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!data) return null;

  const onStep = Math.max(0, elapsed - data.stepSinceMs);
  const sent = new Set(data.pager.filter((m) => m.from === 'hint').map((m) => m.text));

  async function hint(text: string) {
    setError(null);
    const r = await request('host:hint', { teamId: data!.teamId, text });
    if (!r.ok) setError(errorText[r.error]);
    return r.ok;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (custom.trim() && (await hint(custom))) setCustom('');
  }

  return (
    <div className="live">
      <p>{data.label}</p>
      <p className="live-stats">
        <span className={onStep > STUCK_MS ? 'live-stuck' : ''}>
          على الخطوة دي <span className="mono">{formatClock(onStep)}</span>
        </span>
        <span>محاولات غلط {data.wrongOnStep}</span>
      </p>
      {data.answers.length > 0 && (
        <details>
          <summary>الإجابات</summary>
          <ol className="answer-key">
            {data.answers.map((a) => (
              <li key={a.stepId} aria-current={a.stepId === data.stepId ? 'step' : undefined}>
                <strong>{a.label}</strong>
                <span>{a.text}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
      <details>
        <summary>ابعت تلميح</summary>
        <ul className="hint-list">
          {data.hints.map((h) => (
            <li key={h}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={sent.has(h)} onClick={() => hint(h)}>
                {sent.has(h) ? `اتبعت: ${h}` : h}
              </button>
            </li>
          ))}
        </ul>
        <form className="hint-form" onSubmit={submit}>
          <input
            className="field"
            aria-label="تلميح بكلامك"
            placeholder="أو اكتب تلميح بكلامك"
            maxLength={280}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!custom.trim()}>
            ابعت
          </button>
        </form>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
      </details>
    </div>
  );
}
