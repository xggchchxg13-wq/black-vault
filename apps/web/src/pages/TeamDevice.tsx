import { Suspense, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ActionOutcome } from '@bv/engine';
import { normalizeCode } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { clients } from '@bv/catalog/clients';
import { Pager } from '../components/Pager.tsx';
import { errorText, request } from '../lib/socket.ts';
import { SoloBar } from '../components/SoloBar.tsx';
import { RoomFrame } from '../components/RoomFrame.tsx';
import { formatClock, ranking, statusText } from '../lib/format.ts';
import { useElapsed, useRoom } from '../lib/useRoom.ts';

/**
 * The one shared screen a team plays on. Phase 3 mounts the scenario's own game UI in the running state;
 * until then it shows the waiting room, a placeholder, and results.
 */
export function TeamDevice() {
  const code = normalizeCode(useParams().code ?? '');
  const { room, offset, teamId, error, online, released, priv } = useRoom(code, 'team');
  const [sendError, setSendError] = useState<string | null>(null);
  // Solo test mode: remounting the game after a skip drops its stale local state.
  const [skips, setSkips] = useState(0);
  const elapsed = useElapsed(room, offset);
  const scenario = room ? findScenario(room.scenarioId) : undefined;
  const team = room?.teams.find((t) => t.id === teamId);
  const Game = scenario ? clients[scenario.id] : undefined;

  async function send(action: unknown): Promise<ActionOutcome | null> {
    setSendError(null);
    const r = await request('team:action', { action });
    if (r.ok) return r.outcome;
    setSendError(errorText[r.error]);
    setTimeout(() => setSendError(null), 3500);
    return null;
  }

  const rejoin = (
    <Link to={`/join/${code}`} className="btn btn-primary">
      اختار فريقك تاني
    </Link>
  );

  if (released) {
    return (
      <RoomFrame scenarioId={scenario?.id} className="team" error={null} online ready>
        <main className="container center-page">
          <h1>المضيف فصل الجهاز ده عن الفريق.</h1>
          {rejoin}
        </main>
      </RoomFrame>
    );
  }

  return (
    <RoomFrame
      scenarioId={scenario?.id}
      className="team"
      error={error}
      online={online}
      ready={!!room && !!team}
      errorAction={error === 'not_authorized' ? rejoin : undefined}
    >
      {room && team && (
        <main className="team-main" style={{ ['--team' as string]: team.color }}>
          <div>
            <header className="team-bar container">
              <p className="team-bar-name">
                <span className="team-swatch" aria-hidden="true" />
                {team.name}
              </p>
              <p className="team-bar-progress">
                الفصل {Math.min(team.chapter + 1, room.chapterCount)} من {room.chapterCount}
              </p>
              <p className="clock mono">{formatClock(elapsed)}</p>
            </header>

            {room.solo && <SoloBar chapters={room.chapterCount} solution={priv?.solution} onSkipped={() => setSkips((n) => n + 1)} />}
          </div>

          {room.status === 'lobby' && (
            <section className="container stage stage-wait" aria-live="polite">
              <p className="stage-kicker" dir="ltr">
                {scenario?.title}
              </p>
              <h1>مستنيين المضيف يبدأ العملية.</h1>
              <p className="panel-note">قرّبوا من الشاشة. الجهاز ده هو مكتبكم الليلة.</p>
              <ul className="team-roster">
                {room.teams.map((t) => (
                  <li key={t.id} style={{ ['--team' as string]: t.color }} className={t.claimed ? '' : 'is-empty'}>
                    <span className="team-swatch" aria-hidden="true" />
                    {t.name}
                    {t.id === team.id && <span className="you-tag">إنتو</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(room.status === 'running' || room.status === 'paused') && (
            <section className="play" aria-label="القضية">
              {Game && priv?.view ? (
                <Suspense fallback={<p className="panel-note play-loading">بنفتح الملف…</p>}>
                  <Game key={skips} view={priv.view} send={send} />
                </Suspense>
              ) : (
                <p className="panel-note play-loading">بنفتح الملف…</p>
              )}
              {priv && <Pager messages={priv.pager} />}
              {sendError && (
                <p className="play-error" role="alert">
                  {sendError}
                </p>
              )}
              {room.status === 'paused' && (
                <div className="pause-veil" role="status">
                  <h2>العملية متوقفة مؤقتًا</h2>
                  <p>المضيف هيكمّل بعد شوية.</p>
                </div>
              )}
            </section>
          )}

          {room.status === 'finished' && (
            <section className="container stage" aria-labelledby="res-h">
              <h1 id="res-h">{room.winnerTeamId === team.id ? 'إنتو الفريق الكسبان.' : 'العملية انتهت.'}</h1>
              <ol className="results">
                {ranking(room).map((t) => (
                  <li key={t.id} style={{ ['--team' as string]: t.color }}>
                    <span className="team-swatch" aria-hidden="true" />
                    <span>{t.name}</span>
                    <span className="mono">
                      {t.finishedAtMs != null ? formatClock(t.finishedAtMs) : `${t.chapter}/${room.chapterCount}`}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="panel-note">{statusText[room.status]}</p>
              {/* The last team to finish ends the room at the same moment, so its ending is shown here. */}
              {team.finishedAtMs != null && Game && priv?.view != null && (
                <Suspense fallback={null}>
                  <Game view={priv.view} send={send} />
                </Suspense>
              )}
            </section>
          )}
        </main>
      )}
    </RoomFrame>
  );
}
