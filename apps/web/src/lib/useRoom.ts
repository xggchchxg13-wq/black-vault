import { useEffect, useState } from 'react';
import type { ErrorCode, PublicRoom, TeamMonitor, TeamPrivate } from '@bv/engine';
import { elapsedMs } from '@bv/engine';
import { request, socket } from './socket.ts';
import { clearToken, readToken } from './storage.ts';

export type Role = 'host' | 'team' | 'screen';

interface RoomSession {
  room: PublicRoom | null;
  /** Offset to add to Date.now() to get server time. */
  offset: number;
  teamId: string | null;
  error: ErrorCode | null;
  online: boolean;
  released: boolean;
  /** Team devices only. */
  priv: TeamPrivate | null;
  /** Host only. */
  monitor: TeamMonitor[];
}

/**
 * Attaches this tab to a room in the given role and keeps the latest snapshot.
 * Re-attaches automatically on every reconnect, so a dropped Wi-Fi never loses the seat.
 */
export function useRoom(code: string, role: Role): RoomSession {
  const [s, set] = useState<RoomSession>({
    room: null,
    offset: 0,
    teamId: null,
    error: null,
    online: socket.connected,
    released: false,
    priv: null,
    monitor: [],
  });

  useEffect(() => {
    let alive = true;
    const patch = (p: Partial<RoomSession>) => alive && set((prev) => ({ ...prev, ...p }));

    async function attach() {
      patch({ online: true });
      if (role === 'host') {
        const hostToken = readToken('host', code);
        if (!hostToken) return patch({ error: 'not_authorized' });
        const r = await request('host:attach', { code, hostToken });
        if (!r.ok) patch({ error: r.error });
      } else if (role === 'team') {
        const deviceToken = readToken('team', code);
        if (!deviceToken) return patch({ error: 'not_authorized' });
        const r = await request('team:attach', { code, deviceToken });
        if (r.ok) patch({ teamId: r.teamId, error: null });
        else {
          if (r.error === 'not_authorized') clearToken('team', code);
          patch({ error: r.error });
        }
      } else {
        const r = await request('screen:attach', { code });
        if (!r.ok) patch({ error: r.error });
      }
    }

    const onState = (room: PublicRoom) => {
      if (room.code === code) patch({ room, offset: room.serverNow - Date.now() });
    };
    const onPrivate = (priv: TeamPrivate) => patch({ priv });
    const onMonitor = (monitor: TeamMonitor[]) => patch({ monitor });
    const onDown = () => patch({ online: false });
    const onReleased = () => {
      clearToken('team', code);
      patch({ released: true });
    };

    socket.on('connect', attach);
    socket.on('disconnect', onDown);
    socket.on('room:state', onState);
    socket.on('team:released', onReleased);
    socket.on('team:private', onPrivate);
    socket.on('host:monitor', onMonitor);
    if (socket.connected) attach();

    return () => {
      alive = false;
      socket.off('connect', attach);
      socket.off('disconnect', onDown);
      socket.off('room:state', onState);
      socket.off('team:released', onReleased);
      socket.off('team:private', onPrivate);
      socket.off('host:monitor', onMonitor);
    };
  }, [code, role]);

  return s;
}

export function useLanHost(): string | null {
  const [host, setHost] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    request('server:info').then((r) => alive && r.ok && setHost(r.lanHost));
    return () => {
      alive = false;
    };
  }, []);
  return host;
}

/** Live game clock in ms, ticking locally between server snapshots. */
export function useElapsed(room: PublicRoom | null, offset: number): number {
  const [, tick] = useState(0);
  const running = room?.status === 'running';
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [running]);
  return room ? elapsedMs(room, Date.now() + offset) : 0;
}
