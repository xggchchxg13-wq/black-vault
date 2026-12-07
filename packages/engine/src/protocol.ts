import type { ActionOutcome, TeamMonitor, TeamPrivate } from './runtime.ts';

/**
 * Wire protocol between browsers and the game server.
 * The server is the single source of truth; clients only send intents.
 */

export type RoomStatus = 'lobby' | 'running' | 'paused' | 'finished';

/** What anyone in the room (teams, host, big screen) may see. Never contains answers or tokens. */
export interface PublicTeam {
  id: string;
  name: string;
  color: string;
  claimed: boolean;
  connected: boolean;
  /** Chapters cleared, 0..chapterCount. */
  chapter: number;
  /** Elapsed game ms when the team finished, if it did. */
  finishedAtMs: number | null;
  /** The team's run ended in defeat; finishedAtMs is when. */
  lost: boolean;
  hintsUsed: number;
  /** Elapsed game time when the latest chapter was cleared; breaks ties in the ranking. */
  chapterAtMs: number;
  /** In-story devices locked as a penalty. `untilMs` is elapsed game time, so a pause freezes it. */
  locks: DeviceLock[];
}

export interface DeviceLock {
  device: string;
  label: string;
  untilMs: number;
  /** How many times this device has been locked. */
  count: number;
}

export interface PublicRoom {
  code: string;
  scenarioId: string;
  status: RoomStatus;
  chapterCount: number;
  teams: PublicTeam[];
  /** Game clock, in server time. */
  clock: {
    startedAt: number | null;
    pausedAt: number | null;
    pausedTotalMs: number;
    endedAt: number | null;
  };
  winnerTeamId: string | null;
  /** Server Date.now() when this snapshot was sent, for client clock offset. */
  serverNow: number;
}

export type Ack<T = {}> = ({ ok: true } & T) | { ok: false; error: ErrorCode };

export type ErrorCode =
  | 'room_not_found'
  | 'scenario_unavailable'
  | 'bad_request'
  | 'not_authorized'
  | 'team_taken'
  | 'team_not_found'
  | 'wrong_status'
  | 'not_enough_teams'
  | 'cooldown'
  | 'locked';

export interface ClientToServer {
  'room:create': (p: { scenarioId: string; teamCount: number }, ack: (r: Ack<{ code: string; hostToken: string }>) => void) => void;
  'room:peek': (p: { code: string }, ack: (r: Ack<{ room: PublicRoom }>) => void) => void;

  'host:attach': (p: { code: string; hostToken: string }, ack: (r: Ack) => void) => void;
  'host:start': (ack: (r: Ack) => void) => void;
  'host:pause': (ack: (r: Ack) => void) => void;
  'host:resume': (ack: (r: Ack) => void) => void;
  'host:end': (ack: (r: Ack) => void) => void;
  'host:release-team': (p: { teamId: string }, ack: (r: Ack) => void) => void;
  /** Deliver a hint to one team's pager: a prepared one or free text. */
  'host:hint': (p: { teamId: string; text: string }, ack: (r: Ack) => void) => void;

  'team:claim': (p: { code: string; teamId: string }, ack: (r: Ack<{ deviceToken: string; teamId: string }>) => void) => void;
  'team:attach': (p: { code: string; deviceToken: string }, ack: (r: Ack<{ teamId: string }>) => void) => void;

  'team:action': (p: { action: unknown }, ack: (r: Ack<{ outcome: ActionOutcome }>) => void) => void;

  'screen:attach': (p: { code: string }, ack: (r: Ack) => void) => void;

  /** The host machine's LAN address, so the join link works from other devices on the same Wi-Fi. */
  'server:info': (ack: (r: Ack<{ lanHost: string | null }>) => void) => void;
}

export interface ServerToClient {
  'room:state': (room: PublicRoom) => void;
  /** Sent only to the owning team's devices. */
  'team:private': (data: TeamPrivate) => void;
  /** Sent only to the host. */
  'host:monitor': (teams: TeamMonitor[]) => void;
  /** Sent to a team device whose claim was released by the host. */
  'team:released': () => void;
}

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}

/** Elapsed game time in ms, frozen while paused or finished. */
export function elapsedMs(room: Pick<PublicRoom, 'clock'>, now: number): number {
  const c = room.clock;
  if (c.startedAt == null) return 0;
  const end = c.endedAt ?? c.pausedAt ?? now;
  return Math.max(0, end - c.startedAt - c.pausedTotalMs);
}
