import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { PublicTeam } from '@bv/engine';
import { normalizeCode } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { Brand } from '../components/Brand.tsx';
import { ScreenIcon } from '../components/Icons.tsx';
import { RoomFrame } from '../components/RoomFrame.tsx';
import { formatClock, joinUrl, statusText } from '../lib/format.ts';
import { errorText, request } from '../lib/socket.ts';
import { useElapsed, useLanHost, useRoom } from '../lib/useRoom.ts';

export function HostPanel() {
  const code = normalizeCode(useParams().code ?? '');
  const { room, offset, error, online } = useRoom(code, 'host');
  const elapsed = useElapsed(room, offset);
  const lanHost = useLanHost();
  const [actionError, setActionError] = useState<string | null>(null);
  const scenario = room ? findScenario(room.scenarioId) : undefined;

  async function act(e: 'host:start' | 'host:pause' | 'host:resume' | 'host:end') {
    if (e === 'host:end' && !confirm('تنهي اللعبة لكل الفرق؟')) return;
    setActionError(null);
    const r = await request(e);
    if (!r.ok) setActionError(errorText[r.error]);
  }

  async function release(team: PublicTeam) {
    if (!confirm(`تفصل جهاز ${team.name}؟ الفريق هيقدر يدخل تاني من أي جهاز.`)) return;
    const r = await request('host:release-team', { teamId: team.id });
    if (!r.ok) setActionError(errorText[r.error]);
  }

  async function devAdvance(team: PublicTeam) {
    const r = await request('host:dev-advance', { teamId: team.id });
    if (!r.ok) setActionError(errorText[r.error]);
  }

  const claimed = room?.teams.filter((t) => t.claimed).length ?? 0;

  return (
    <RoomFrame scenarioId={scenario?.id} className="host" error={error} online={online} ready={!!room}>
      {room && (
        <>
          <header className="topbar container">
            <Brand />
            <div className="host-status">
              <span className={`status-pill status-${room.status}`}>{statusText[room.status]}</span>
              <span className="clock mono" aria-label="الوقت">
                {formatClock(elapsed)}
              </span>
            </div>
          </header>

          <main className="container host-main">
            <aside className="host-side">
              <section className="panel code-panel" aria-labelledby="code-h">
                <h2 id="code-h" className="panel-label">
                  كود الروم
                </h2>
                <p className="room-code mono">{room.code}</p>
                <p className="panel-note url-line" dir="ltr">
                  {joinUrl(room.code, lanHost)}
                </p>
                <Link to={`/screen/${room.code}`} target="_blank" className="btn btn-ghost btn-sm">
                  <ScreenIcon />
                  افتح الشاشة الكبيرة
                </Link>
              </section>

              <section className="panel controls" aria-label="التحكم في اللعبة">
                <p className="panel-label">{scenario?.title}</p>
                {room.status === 'lobby' && (
                  <>
                    <button className="btn btn-primary" onClick={() => act('host:start')} disabled={claimed < 2}>
                      ابدأ العملية
                    </button>
                    <p className="panel-note">
                      {claimed < 2 ? `دخل ${claimed} من ${room.teams.length}. محتاجين فريقين على الأقل.` : `دخل ${claimed} من ${room.teams.length} فرق.`}
                    </p>
                  </>
                )}
                {room.status === 'running' && (
                  <button className="btn btn-ghost" onClick={() => act('host:pause')}>
                    إيقاف مؤقت
                  </button>
                )}
                {room.status === 'paused' && (
                  <button className="btn btn-primary" onClick={() => act('host:resume')}>
                    كمّل
                  </button>
                )}
                {(room.status === 'running' || room.status === 'paused') && (
                  <button className="btn btn-danger" onClick={() => act('host:end')}>
                    إنهاء اللعبة
                  </button>
                )}
                {room.status === 'finished' && <p className="panel-note">اللعبة خلصت. النتيجة على الشاشة الكبيرة.</p>}
                {actionError && (
                  <p className="error-text" role="alert">
                    {actionError}
                  </p>
                )}
              </section>
            </aside>

            <section className="host-teams" aria-label="الفرق">
              {room.teams.map((t) => (
                <article key={t.id} className="team-tile" style={{ ['--team' as string]: t.color }}>
                  <header className="team-tile-head">
                    <span className="team-swatch" aria-hidden="true" />
                    <h3>{t.name}</h3>
                    {room.winnerTeamId === t.id && <span className="winner-tag">الفايز</span>}
                  </header>
                  <p className="team-conn">
                    {!t.claimed ? 'مستني جهاز' : t.connected ? 'متصل' : 'الاتصال مقطوع'}
                  </p>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label={`تقدم ${t.name}`}
                    aria-valuemin={0}
                    aria-valuemax={room.chapterCount}
                    aria-valuenow={t.chapter}
                  >
                    {Array.from({ length: room.chapterCount }, (_, i) => (
                      <span key={i} className={i < t.chapter ? 'seg seg-done' : 'seg'} />
                    ))}
                  </div>
                  <p className="team-meta">
                    <span>
                      الفصل {t.chapter} من {room.chapterCount}
                    </span>
                    <span>هنتات {t.hintsUsed}</span>
                    {t.finishedAtMs != null && <span className="mono">{formatClock(t.finishedAtMs)}</span>}
                  </p>
                  <div className="team-actions">
                    {t.claimed && (
                      <button className="btn btn-ghost btn-sm" onClick={() => release(t)}>
                        افصل الجهاز
                      </button>
                    )}
                    {import.meta.env.DEV && room.status === 'running' && t.claimed && t.finishedAtMs == null && (
                      <button className="btn btn-ghost btn-sm" onClick={() => devAdvance(t)}>
                        تجربة: فصل +1
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          </main>
        </>
      )}
    </RoomFrame>
  );
}
