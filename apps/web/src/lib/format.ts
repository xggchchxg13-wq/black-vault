import type { PublicRoom, PublicTeam } from '@bv/engine';

export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Finished teams by finish time, then everyone else by chapters cleared. */
export function ranking(room: PublicRoom): PublicTeam[] {
  return room.teams
    .filter((t) => t.claimed)
    .sort((a, b) => {
      if (a.lost !== b.lost) return a.lost ? 1 : -1;
      if (a.finishedAtMs != null && b.finishedAtMs != null) return a.finishedAtMs - b.finishedAtMs;
      if (a.finishedAtMs != null) return -1;
      if (b.finishedAtMs != null) return 1;
      return b.chapter - a.chapter || a.chapterAtMs - b.chapterAtMs;
    });
}

/** A team's line in a results list. */
export function teamScore(t: PublicTeam, chapterCount: number): string {
  if (t.lost) return 'خسرت';
  return t.finishedAtMs != null ? formatClock(t.finishedAtMs) : `${t.chapter}/${chapterCount}`;
}

export const statusText: Record<PublicRoom['status'], string> = {
  lobby: 'في انتظار البداية',
  running: 'العملية شغّالة',
  paused: 'متوقفة مؤقتًا',
  finished: 'انتهت',
};

/** Join link for other devices. When the host opened the site as localhost, swap in the machine's LAN address. */
export function joinUrl(code: string, lanHost: string | null = null): string {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const origin = local && lanHost ? `${location.protocol}//${lanHost}${location.port ? `:${location.port}` : ''}` : location.origin;
  // GitHub Pages serves one file, so its routes live after the #.
  return import.meta.env.MODE === 'pages' ? `${origin}${location.pathname}#/join/${code}` : `${origin}/join/${code}`;
}
