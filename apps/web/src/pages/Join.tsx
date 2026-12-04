import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { PublicRoom } from '@bv/engine';
import { normalizeCode } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { Brand } from '../components/Brand.tsx';
import { errorText, request } from '../lib/socket.ts';
import { readToken, writeToken } from '../lib/storage.ts';

/** Team device flow: room code → pick your team → team screen. */
export function Join() {
  const params = useParams();
  const navigate = useNavigate();
  const code = normalizeCode(params.code ?? '');
  const [input, setInput] = useState(code);
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (code.length !== 5) return;
    // Already holding a seat in this room: go straight back to it.
    if (readToken('team', code)) {
      navigate(`/team/${code}`, { replace: true });
      return;
    }
    let alive = true;
    setError(null);
    setRoom(null);
    request('room:peek', { code }).then((r) => {
      if (!alive) return;
      if (r.ok) setRoom(r.room);
      else setError(errorText[r.error]);
    });
    return () => {
      alive = false;
    };
  }, [code, navigate]);

  function submitCode(e: FormEvent) {
    e.preventDefault();
    const c = normalizeCode(input);
    if (c.length === 5) navigate(`/join/${c}`);
  }

  async function claim(teamId: string) {
    setBusy(true);
    setError(null);
    const r = await request('team:claim', { code, teamId });
    setBusy(false);
    if (!r.ok) {
      setError(errorText[r.error]);
      const again = await request('room:peek', { code });
      if (again.ok) setRoom(again.room);
      return;
    }
    writeToken('team', code, r.deviceToken);
    navigate(`/team/${code}`);
  }

  const scenario = room ? findScenario(room.scenarioId) : undefined;

  return (
    <div className="join" data-scenario={scenario?.id}>
      <header className="topbar container">
        <Brand />
      </header>
      <main className="container join-main">
        {!room ? (
          <section className="panel join-panel" aria-labelledby="join-title">
            <h1 id="join-title">ادخل كود الروم</h1>
            <p className="panel-note">الكود 5 حروف، ظاهر على شاشة المضيف.</p>
            <form onSubmit={submitCode} className="join-form">
              <label htmlFor="join-code" className="visually-hidden">
                كود الروم
              </label>
              <input
                id="join-code"
                className="field code-field"
                dir="ltr"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={5}
                placeholder="XXXXX"
                value={input}
                onChange={(e) => setInput(normalizeCode(e.target.value))}
                autoFocus
              />
              <button type="submit" className="btn btn-primary" disabled={input.length !== 5}>
                دخول
              </button>
            </form>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
          </section>
        ) : (
          <section className="join-teams" aria-labelledby="pick-title">
            <p className="join-room">
              {scenario?.title} <span className="mono">{room.code}</span>
            </p>
            <h1 id="pick-title">إنتو أنهي فريق؟</h1>
            <p className="panel-note">الجهاز ده هيبقى جهاز الفريق طول اللعبة.</p>
            <ul className="team-pick">
              {room.teams.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className="team-pick-btn"
                    style={{ ['--team' as string]: t.color }}
                    disabled={t.claimed || busy || room.status === 'finished'}
                    onClick={() => claim(t.id)}
                  >
                    <span className="team-swatch" aria-hidden="true" />
                    <span className="team-pick-name">{t.name}</span>
                    <span className="team-pick-state">{t.claimed ? 'اتاخد' : 'متاح'}</span>
                  </button>
                </li>
              ))}
            </ul>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            <Link to="/join" className="btn btn-ghost btn-sm" onClick={() => setRoom(null)}>
              كود تاني
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
