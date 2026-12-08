import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isPlayable } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { covers } from '@bv/catalog/covers';
import { Brand } from '../components/Brand.tsx';
import { CaseFacts, CaseTitle } from '../components/CaseTitle.tsx';
import { CodeInput } from '../components/CodeInput.tsx';
import { errorText, isPreview, request } from '../lib/socket.ts';
import { writeToken } from '../lib/storage.ts';
import { NotFound } from './NotFound.tsx';

/** Case page: the art as a large tile with the title, and one card with both ways in (host a room / join one). */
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
    if (code.length === 5) navigate(`/join/${code}`);
  }

  const { min, max } = scenario.teams;
  const counts = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return (
    <div className="entry-page" data-scenario={scenario.id}>
      <header className="topbar">
        <Brand />
        <Link to="/" className="btn btn-ghost btn-sm">
          كل القضايا
        </Link>
      </header>

      <main className="entry-grid">
        <section className="tile tile-feature entry-hero" aria-labelledby="case-title">
          <img className="tile-art" src={covers[scenario.id]} alt="" />
          <CaseFacts facts={scenario.facts.slice(0, 2)} />
          <CaseTitle as="h1" id="case-title" title={scenario.title} />
          <p className="tagline">{scenario.tagline}</p>
        </section>

        <div className="panel entry-card">
          {isPreview && (
            <p className="error-text" role="note">
              دي نسخة معاينة للشكل بس. اللعب محتاج سيرفر اللعبة شغّال.
            </p>
          )}

          <section className="entry-group" aria-labelledby="host-h">
            <h2 id="host-h" className="label">
              عدد الفرق
            </h2>
            <div className="choice" role="radiogroup" aria-labelledby="host-h">
              {counts.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={teamCount === n}
                  className="choice-opt"
                  onClick={() => setTeamCount(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={createRoom} disabled={busy || isPreview}>
              {busy ? 'بيتفتح…' : 'افتح روم'}
            </button>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
          </section>

          <p className="or-rule">أو ادخل روم مفتوحة</p>

          <form onSubmit={join} className="entry-group" aria-label="ادخل روم بالكود">
            <CodeInput id="entry-code" value={code} onChange={setCode} />
            <button type="submit" className="btn btn-ghost btn-lg btn-block" disabled={code.length !== 5 || isPreview}>
              دخول
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
