// TEMPORARY: controls for the solo test mode.
import { useState } from 'react';
import { errorText, request } from '../lib/socket.ts';

export function SoloBar({ chapters, solution, onSkipped }: { chapters: number; solution?: string[]; onSkipped: () => void }) {
  const [error, setError] = useState<string | null>(null);

  async function skip() {
    const r = await request('solo:skip');
    setError(r.ok ? null : errorText[r.error]);
    if (r.ok) onSkipped();
  }

  async function jump(chapter: number) {
    const r = await request('solo:jump', { chapter });
    if (!r.ok) return setError(errorText[r.error]);
    // Forget which chapter intros were seen, so they play again.
    try {
      for (const k of Object.keys(sessionStorage)) if (k.startsWith('bv.ch')) sessionStorage.removeItem(k);
    } catch {
      /* intros just stay skipped */
    }
    location.reload();
  }

  return (
    <nav className="container solo-bar" aria-label="أدوات التجربة">
      <button type="button" className="btn btn-primary btn-sm" onClick={skip}>
        عدّي الخطوة
      </button>
      <span>روح لفصل</span>
      {Array.from({ length: chapters }, (_, i) => (
        <button key={i} type="button" className="btn btn-ghost btn-sm" onClick={() => jump(i + 1)}>
          {i + 1}
        </button>
      ))}
      {error && <span role="alert">{error}</span>}
      {!!solution?.length && (
        <details className="solo-answer" open>
          <summary>الحل</summary>
          {solution.map((line) => (
            <p key={line} dir="auto">
              {line}
            </p>
          ))}
        </details>
      )}
    </nav>
  );
}
