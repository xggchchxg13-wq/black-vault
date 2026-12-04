import { randomBytes, randomUUID } from 'node:crypto';
import type { ErrorCode, PublicRoom, RoomStatus, ScenarioMeta } from '@bv/engine';
import { isPlayable } from '@bv/engine';
import { findScenario } from '@bv/catalog';

/** Room state lives only here, on the server. Clients get sanitized snapshots via toPublic(). */
export interface Team {
  id: string;
  name: string;
  color: string;
  deviceToken: string | null;
  connected: boolean;
  chapter: number;
  finishedAtMs: number | null;
  hintsUsed: number;
}

export interface Room {
  code: string;
  scenario: ScenarioMeta;
  hostToken: string;
  status: RoomStatus;
  teams: Team[];
  startedAt: number | null;
  pausedAt: number | null;
  pausedTotalMs: number;
  endedAt: number | null;
  winnerTeamId: string | null;
  lastActivity: number;
}

export class RoomError extends Error {
  constructor(public code: ErrorCode) {
    super(code);
  }
}

// No 0/O, 1/I/L: codes are read aloud across a room and typed on tablets.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;

export class RoomStore {
  private rooms = new Map<string, Room>();

  constructor(private now: () => number = Date.now) {}

  create(scenarioId: string, teamCount: number): Room {
    const scenario = findScenario(scenarioId);
    if (!isPlayable(scenario)) throw new RoomError('scenario_unavailable');
    if (!Number.isInteger(teamCount) || teamCount < scenario.teams.min || teamCount > scenario.teams.max) {
      throw new RoomError('bad_request');
    }
    const room: Room = {
      code: this.freshCode(),
      scenario,
      hostToken: randomUUID(),
      status: 'lobby',
      teams: scenario.teamSlots.slice(0, teamCount).map((slot, i) => ({
        id: `t${i + 1}`,
        name: slot.name,
        color: slot.color,
        deviceToken: null,
        connected: false,
        chapter: 0,
        finishedAtMs: null,
        hintsUsed: 0,
      })),
      startedAt: null,
      pausedAt: null,
      pausedTotalMs: 0,
      endedAt: null,
      winnerTeamId: null,
      lastActivity: this.now(),
    };
    this.rooms.set(room.code, room);
    return room;
  }

  get(code: string): Room {
    const room = this.rooms.get(code);
    if (!room) throw new RoomError('room_not_found');
    room.lastActivity = this.now();
    return room;
  }

  assertHost(room: Room, hostToken: string) {
    if (!hostToken || room.hostToken !== hostToken) throw new RoomError('not_authorized');
  }

  claimTeam(room: Room, teamId: string): Team {
    const team = this.team(room, teamId);
    if (team.deviceToken) throw new RoomError('team_taken');
    if (room.status === 'finished') throw new RoomError('wrong_status');
    team.deviceToken = randomUUID();
    return team;
  }

  teamByToken(room: Room, deviceToken: string): Team {
    const team = room.teams.find((t) => t.deviceToken && t.deviceToken === deviceToken);
    if (!team) throw new RoomError('not_authorized');
    return team;
  }

  releaseTeam(room: Room, teamId: string): Team {
    const team = this.team(room, teamId);
    team.deviceToken = null;
    team.connected = false;
    return team;
  }

  start(room: Room) {
    if (room.status !== 'lobby') throw new RoomError('wrong_status');
    if (room.teams.filter((t) => t.deviceToken).length < 2) throw new RoomError('not_enough_teams');
    room.status = 'running';
    room.startedAt = this.now();
  }

  pause(room: Room) {
    if (room.status !== 'running') throw new RoomError('wrong_status');
    room.status = 'paused';
    room.pausedAt = this.now();
  }

  resume(room: Room) {
    if (room.status !== 'paused' || room.pausedAt == null) throw new RoomError('wrong_status');
    room.pausedTotalMs += this.now() - room.pausedAt;
    room.pausedAt = null;
    room.status = 'running';
  }

  end(room: Room) {
    if (room.status === 'finished' || room.status === 'lobby') throw new RoomError('wrong_status');
    if (room.pausedAt != null) this.resume(room);
    room.status = 'finished';
    room.endedAt = this.now();
  }

  /**
   * Record that a team cleared a chapter. Phase 3's engine calls this after server-side validation.
   * The first team to clear the last chapter wins; the room ends when every claimed team has finished.
   */
  advance(room: Room, teamId: string) {
    if (room.status !== 'running') throw new RoomError('wrong_status');
    const team = this.team(room, teamId);
    if (team.finishedAtMs != null) return;
    team.chapter = Math.min(team.chapter + 1, room.scenario.chapterCount);
    if (team.chapter === room.scenario.chapterCount) {
      team.finishedAtMs = this.elapsed(room);
      room.winnerTeamId ??= team.id;
      if (room.teams.filter((t) => t.deviceToken).every((t) => t.finishedAtMs != null)) this.end(room);
    }
  }

  elapsed(room: Room): number {
    if (room.startedAt == null) return 0;
    const end = room.endedAt ?? room.pausedAt ?? this.now();
    return Math.max(0, end - room.startedAt - room.pausedTotalMs);
  }

  toPublic(room: Room): PublicRoom {
    return {
      code: room.code,
      scenarioId: room.scenario.id,
      status: room.status,
      chapterCount: room.scenario.chapterCount,
      teams: room.teams.map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        claimed: !!t.deviceToken,
        connected: t.connected,
        chapter: t.chapter,
        finishedAtMs: t.finishedAtMs,
        hintsUsed: t.hintsUsed,
      })),
      clock: {
        startedAt: room.startedAt,
        pausedAt: room.pausedAt,
        pausedTotalMs: room.pausedTotalMs,
        endedAt: room.endedAt,
      },
      winnerTeamId: room.winnerTeamId,
      serverNow: this.now(),
    };
  }

  /** Drop rooms nobody has touched for ROOM_TTL_MS. Returns removed codes. */
  sweep(): string[] {
    const cutoff = this.now() - ROOM_TTL_MS;
    const removed: string[] = [];
    for (const [code, room] of this.rooms) {
      if (room.lastActivity < cutoff) {
        this.rooms.delete(code);
        removed.push(code);
      }
    }
    return removed;
  }

  private team(room: Room, teamId: string): Team {
    const team = room.teams.find((t) => t.id === teamId);
    if (!team) throw new RoomError('team_not_found');
    return team;
  }

  private freshCode(): string {
    for (;;) {
      const bytes = randomBytes(5);
      const code = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
      if (!this.rooms.has(code)) return code;
    }
  }
}
