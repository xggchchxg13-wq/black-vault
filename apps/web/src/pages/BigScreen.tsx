import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { normalizeCode } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { covers } from '@bv/catalog/covers';
import { RoomFrame } from '../components/RoomFrame.tsx';
import { CaseTitle } from '../components/CaseTitle.tsx';
import { formatClock, teamScore, joinUrl, ranking } from '../lib/format.ts';
import { Locks } from '../components/Locks.tsx';
import { useElapsed, useLanHost, useRoom } from '../lib/useRoom.ts';

/** Projector view for the whole room: join code before the game, the live race during it, the podium after. No answers ever. */
export function BigScreen() {
  const code = normalizeCode(useParams().code ?? '');
  const { room, offset, error, online } = useRoom(code, 'screen');
  const elapsed = useElapsed(room, offset);
  const scenario = room ? findScenario(room.scenarioId) : undefined;
  const announce = useChapterAnnouncements(room);
  const lanHost = useLanHost();
  const winner = room?.teams.find((t) => t.id === room.winnerTeamId);

  return (
    <RoomFrame scenarioId={scenario?.id} className="screen" error={error} online={online} ready={!!room}>
      {room && scenario && (
        <main className="screen-main">
          <div className="screen-art" aria-hidden="true">
            <img src={covers[scenario.id]} alt="" />
          </div>

          <header className="screen-head">
            <CaseTitle as="h1" title={scenario.title} className="screen-title" />
            {room.status !== 'lobby' && <p className="screen-clock mono">{formatClock(elapsed)}</p>}
          </header>

          {room.status === 'lobby' && (
            <section className="screen-join">
              <p className="screen-join-label">ادخلوا من جهاز كل فريق</p>
              <p className="screen-code mono" dir="ltr">
                {room.code}
              </p>
              <p className="screen-url" dir="ltr">
                {joinUrl(room.code, lanHost)}
              </p>
              <ul className="screen-roster">
                {room.teams.map((t) => (
                  <li key={t.id} style={{ ['--team' as string]: t.color }} className={t.claimed ? 'chip is-in' : 'chip'}>
                    <span className="team-swatch" aria-hidden="true" />
                    {t.name}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(room.status === 'running' || room.status === 'paused') && (
            <section className="race" aria-label="سباق الفرق">
              {winner && (
                <p className="race-winner" style={{ ['--team' as string]: winner.color }}>
                  {winner.name} خلّصت الأول. الباقي لسه بيلعب على المراكز.
                </p>
              )}
              {room.teams
                .filter((t) => t.claimed)
                .map((t) => (
                  <div key={t.id} className="lane" style={{ ['--team' as string]: t.color }}>
                    <p className="lane-name">
                      {t.name} <Locks team={t} elapsed={elapsed} />
                    </p>
                    <div className="lane-track">
                      {Array.from({ length: room.chapterCount }, (_, i) => (
                        <span key={i} className={i < t.chapter ? 'seg seg-done' : 'seg'} />
                      ))}
                    </div>
                    <p className="lane-count mono">
                      {teamScore(t, room.chapterCount)}
                    </p>
                  </div>
                ))}
              {room.status === 'paused' && (
                <div className="screen-paused" role="status">
                  <span className="pause-mark" aria-hidden="true" />
                  <p>متوقفة مؤقتًا</p>
                </div>
              )}
            </section>
          )}

          {room.status === 'finished' && (
            <section className="podium" aria-labelledby="podium-h">
              <h2 id="podium-h">النتيجة</h2>
              <ol>
                {ranking(room).map((t, i) => (
                  <li key={t.id} style={{ ['--team' as string]: t.color }} className={i === 0 ? 'first' : ''}>
                    <span className="podium-rank mono">{i + 1}</span>
                    <span className="podium-name">{t.name}</span>
                    <span className="mono">
                      {teamScore(t, room.chapterCount)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <p className="screen-announce" role="status" aria-live="polite" key={announce?.id}>
            {announce?.text}
          </p>
        </main>
      )}
    </RoomFrame>
  );
}

/** Announces "team X opened chapter N" for a few seconds whenever a team advances. */
function useChapterAnnouncements(room: ReturnType<typeof useRoom>['room']) {
  const prev = useRef<Map<string, number>>(new Map());
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    if (!room) return;
    for (const t of room.teams) {
      const before = prev.current.get(t.id);
      if (before != null && (t.chapter > before || (t.lost && before >= 0))) {
        const text =
          t.lost ? `${t.name} خسرت.` : t.finishedAtMs != null ? `${t.name} خلّصت القضية.` : `${t.name} عدّت الفصل ${t.chapter}.`;
        setMsg({ id: Date.now(), text });
      }
      // -1 marks a defeat that has already been announced.
      prev.current.set(t.id, t.lost ? -1 : t.chapter);
    }
  }, [room]);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), 6000);
    return () => clearTimeout(id);
  }, [msg]);

  return msg;
}
