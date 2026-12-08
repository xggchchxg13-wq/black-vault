import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isPlayable } from '@bv/engine';
import { catalog, findScenario } from '@bv/catalog';
import { covers } from '@bv/catalog/covers';
import { Brand } from '../components/Brand.tsx';
import { CaseFacts, CaseTitle } from '../components/CaseTitle.tsx';
import { CodeInput } from '../components/CodeInput.tsx';
import { errorText, isPreview, request } from '../lib/socket.ts';
import { writeToken } from '../lib/storage.ts';
import { NotFound } from './NotFound.tsx';

/** Title stage: the case's art full-bleed, its title, and one plate with both ways in (host a room / join one). */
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
  const others = catalog.filter((s) => s.id !== scenario.id && isPlayable(s));

  return (
    <div className="stage-page" data-scenario={scenario.id}>
      <div className="stage-art" aria-hidden="true">
        <img src={covers[scenario.id]} alt="" />
      </div>

      <header className="topbar topbar-over">
        <Brand />
        <Link to="/" className="btn btn-on-art btn-sm">
          كل القضايا
        </Link>
      </header>

      <main className="stage-main">
        <div className="stage-head">
          <CaseFacts facts={scenario.facts} />
          <CaseTitle as="h1" title={scenario.title} />
          <p className="tagline">{scenario.tagline}</p>
        </div>

        {isPreview && (
          <p className="error-text" role="note">
            دي نسخة معاينة للشكل بس. اللعب محتاج سيرفر اللعبة شغّال.
          </p>
        )}

        <div className="plate entry-plate">
          <section className="entry-group" aria-labelledby="host-h">
            <h2 id="host-h" className="label">
              إنت المضيف؟ افتح روم جديد
            </h2>
            <div className="entry-row">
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
              <button type="button" className="btn btn-primary btn-lg" onClick={createRoom} disabled={busy || isPreview}>
                {busy ? 'بيتفتح…' : 'افتح الروم'}
              </button>
            </div>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
          </section>

          <span className="entry-rule" aria-hidden="true" />

          <section className="entry-group" aria-labelledby="join-h">
            <h2 id="join-h" className="label">
              على جهاز الفريق؟ اكتب الكود اللي عند المضيف
            </h2>
            <form onSubmit={join} className="entry-row">
              <CodeInput id="entry-code" value={code} onChange={setCode} />
              <button type="submit" className="btn btn-ghost btn-lg" disabled={code.length !== 5 || isPreview}>
                دخول
              </button>
            </form>
          </section>
        </div>

        {others.length > 0 && (
          <nav className="stage-others" aria-label="قضايا تانية">
            <span className="note">قضايا تانية:</span>
            {others.map((s) => (
              <Link key={s.id} to={`/play/${s.id}`} className="other-case">
                <img src={covers[s.id]} alt="" />
                {s.title}
              </Link>
            ))}
          </nav>
        )}
      </main>
    </div>
  );
}
