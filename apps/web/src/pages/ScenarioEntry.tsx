import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isPlayable, normalizeCode } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { covers } from '@bv/catalog/covers';
import { Brand } from '../components/Brand.tsx';
import { errorText, isPreview, request } from '../lib/socket.ts';
import { writeToken } from '../lib/storage.ts';
import { NotFound } from './NotFound.tsx';

export function ScenarioEntry() {
  const { scenarioId = '' } = useParams();
  const scenario = findScenario(scenarioId);
  const navigate = useNavigate();
  const [teamCount, setTeamCount] = useState(4);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guard: a coming-soon or unknown id can never reach room creation, even by typing the URL.
  if (!isPlayable(scenario)) return <NotFound />;

  async function createRoom() {
    setBusy(true);
    setError(null);
    const r = await request('room:create', { scenarioId: scenario!.id, teamCount });
    setBusy(false);
    if (!r.ok) return setError(errorText[r.error]);
    writeToken('host', r.code, r.hostToken);
    navigate(`/host/${r.code}`);
  }

  function join(e: FormEvent) {
    e.preventDefault();
    const c = normalizeCode(code);
    if (c.length === 5) navigate(`/join/${c}`);
  }

  const { min, max } = scenario.teams;

  return (
    <div className="entry" data-scenario={scenario.id}>
      <div className="entry-art" aria-hidden="true">
        <img src={covers[scenario.id]} alt="" />
      </div>

      <header className="topbar container">
        <Brand />
        <Link to="/" className="btn btn-ghost btn-sm">
          كل القضايا
        </Link>
      </header>

      <main className="container entry-main">
        <div className="entry-head">
          <h1 className="entry-title">
            {scenario.title}
          </h1>
          <p className="entry-tagline">{scenario.tagline}</p>
        </div>

        {isPreview && (
          <p className="error-text" role="note">
            دي نسخة معاينة للشكل بس. اللعب محتاج سيرفر اللعبة شغّال.
          </p>
        )}

        <div className="entry-actions">
          <section className="panel" aria-labelledby="host-h">
            <h2 id="host-h">افتح روم جديد</h2>
            <p className="panel-note">إنت المضيف. هتشوف كل الفرق وتتحكم في اللعبة.</p>

            <div className="stepper" role="group" aria-label="عدد الفرق">
              <button
                type="button"
                className="btn btn-ghost stepper-btn"
                onClick={() => setTeamCount((n) => Math.max(min, n - 1))}
                disabled={teamCount <= min}
                aria-label="فريق أقل"
              >
                −
              </button>
              <output className="stepper-value" aria-live="polite">
                <strong>{teamCount}</strong> فرق
              </output>
              <button
                type="button"
                className="btn btn-ghost stepper-btn"
                onClick={() => setTeamCount((n) => Math.min(max, n + 1))}
                disabled={teamCount >= max}
                aria-label="فريق زيادة"
              >
                +
              </button>
            </div>

            <button type="button" className="btn btn-primary panel-cta" onClick={createRoom} disabled={busy || isPreview}>
              {busy ? 'بيتفتح…' : 'افتح الروم'}
            </button>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
          </section>

          <section className="panel" aria-labelledby="join-h">
            <h2 id="join-h">انضم لروم</h2>
            <p className="panel-note">على جهاز الفريق، اكتب الكود اللي ظاهر عند المضيف.</p>
            <form onSubmit={join} className="join-form">
              <label htmlFor="entry-code" className="visually-hidden">
                كود الروم
              </label>
              <input
                id="entry-code"
                className="field code-field"
                dir="ltr"
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={5}
                placeholder="XXXXX"
                value={code}
                onChange={(e) => setCode(normalizeCode(e.target.value))}
              />
              <button type="submit" className="btn btn-ghost" disabled={code.length !== 5 || isPreview}>
                دخول
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
