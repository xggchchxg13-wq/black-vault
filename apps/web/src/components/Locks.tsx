import type { PublicTeam } from '@bv/engine';
import { formatClock } from '../lib/format.ts';

/** Penalty locks on a team's in-story devices, counting down in game time. */
export function Locks({ team, elapsed, showCount = false }: { team: PublicTeam; elapsed: number; showCount?: boolean }) {
  const locks = team.locks ?? [];
  const live = locks.filter((l) => l.untilMs > elapsed);
  const total = locks.reduce((n, l) => n + l.count, 0);
  if (!live.length && !(showCount && total)) return null;
  return (
    <span className="locks">
      {live.map((l) => (
        <span key={l.device} className="lock-note" role="status">
          {l.label} مقفول <bdi className="mono">{formatClock(l.untilMs - elapsed)}</bdi>
        </span>
      ))}
      {showCount && total > 0 && <span className="lock-count">أقفال {total}</span>}
    </span>
  );
}
