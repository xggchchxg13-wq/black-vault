import { Suspense, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ActionOutcome } from '@bv/engine';
import { normalizeCode } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { clients } from '@bv/catalog/clients';
import { Pager } from '../components/Pager.tsx';
import { Locks } from '../components/Locks.tsx';
import { GameGuard } from '../components/GameGuard.tsx';
import { errorText, request } from '../lib/socket.ts';
import { RoomFrame } from '../components/RoomFrame.tsx';
import { CaseTitle } from '../components/CaseTitle.tsx';
import { formatClock, teamScore, ranking, statusText } from '../lib/format.ts';
import { useElapsed, useRoom } from '../lib/useRoom.ts';
import { covers } from '@bv/catalog/covers';

/**
 * The one shared screen a team plays on. Phase 3 mounts the scenario's own game UI in the running state;
 * until then it shows the waiting room, a placeholder, and results.
 */
export function TeamDevice() {
  const code = normalizeCode(useParams().code ?? '');
  const { room, offset, teamId, error, online, released, priv } = useRoom(code, 'team');
  const [sendError, setSendError] = useState<string | null>(null);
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
          {scenario && (room.status === 'lobby' || room.status === 'finished') && (
            <div className="stage-art stage-art-dim" aria-hidden="true">
              <img src={covers[scenario.id]} alt="" />
            </div>
          )}
          <header className="team-bar">
            <p className="team-bar-name">
              <span className="team-swatch" aria-hidden="true" />
              {team.name}
            </p>
            <div className="team-bar-progress">
              <span className="pips" aria-hidden="true">
                {Array.from({ length: room.chapterCount }, (_, i) => (
                  <i key={i} className={i < team.chapter ? 'is-done' : i === team.chapter ? 'is-now' : ''} />
                ))}
              </span>
              <span>
                الفصل {Math.min(team.chapter + 1, room.chapterCount)} من {room.chapterCount}
              </span>
            </div>
            <p className="clock mono">{formatClock(elapsed)}</p>
          </header>

          {room.status === 'lobby' && (
            <section className="container stage stage-wait" aria-live="polite">
              {scenario && <CaseTitle title={scenario.title} className="wait-case" as="p" />}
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
            <section
              className="play"
              aria-label="القضية"
              data-locked={(team.locks ?? []).filter((l) => l.untilMs > elapsed).map((l) => l.device).join(' ') || undefined}
            >
              <div className="play-locks container">
                <Locks team={team} elapsed={elapsed} />
              </div>
              {Game && priv?.view ? (
                <GameGuard>
                  <Suspense fallback={<p className="panel-note play-loading">بنفتح الملف…</p>}>
                    <Game view={priv.view} send={send} />
                  </Suspense>
                </GameGuard>
              ) : (
                <p className="panel-note play-loading">بنفتح الملف…</p>
              )}
              {priv && <Pager messages={priv.pager} phone={scenario?.messenger === 'phone'} />}
              {sendError && (
                <p className="play-error" role="alert">
                  {sendError}
                </p>
              )}
              {room.status === 'paused' && (
                <div className="pause-veil" role="status">
                  <span className="pause-mark" aria-hidden="true" />
                  <h2>العملية متوقفة مؤقتًا</h2>
                  <p>المضيف هيكمّل بعد شوية.</p>
                </div>
              )}
            </section>
          )}

          {room.status === 'finished' && (
            <section className="container stage" aria-labelledby="res-h">
              <h1 id="res-h">{team.lost ? 'خسرتوا.' : room.winnerTeamId === team.id ? 'مبروك، إنتو الفريق الكسبان.' : 'العملية انتهت.'}</h1>
              <ol className="results">
                {ranking(room).map((t) => (
                  <li key={t.id} style={{ ['--team' as string]: t.color }}>
                    <span className="team-swatch" aria-hidden="true" />
                    <span>{t.name}</span>
                    <span className="mono">
                      {teamScore(t, room.chapterCount)}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="panel-note">{statusText[room.status]}</p>
              {/* The last team to finish ends the room at the same moment, so its ending is shown here. */}
              {team.finishedAtMs != null && Game && priv?.view != null && (
                <GameGuard>
                  <Suspense fallback={null}>
                    <Game view={priv.view} send={send} />
                  </Suspense>
                </GameGuard>
              )}
            </section>
          )}
        </main>
      )}
    </RoomFrame>
  );
}
