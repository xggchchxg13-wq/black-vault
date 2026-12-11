import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { ActionOutcome, DeviceLock, ErrorCode, PagerMessage, PublicRoom, RoomStatus, ScenarioMeta, TeamMonitor, TeamPrivate } from '@bv/engine';
import { isPlayable } from '@bv/engine';
import { findScenario } from '@bv/catalog';
import { serverModules } from '@bv/catalog/server';

/** Room state lives only here, on the server. Clients get sanitized snapshots via toPublic(). */
export interface Team {
  id: string;
  name: string;
  color: string;
  deviceToken: string | null;
  connected: boolean;
  chapter: number;
  finishedAtMs: number | null;
  lost?: boolean;
  hintsUsed: number;
  chapterAtMs: number;
  /** Scenario-owned secret state. */
  game: unknown;
  pager: PagerMessage[];
  stepId: string;
  stepSinceMs: number;
  wrongOnStep: number;
  /** Server time before which further actions are refused, to stop brute forcing. */
  cooldownUntil: number;
  /** Penalty locks per in-story device. Kept across steps, saved to disk, measured in game time. */
  locks?: Record<string, DeviceLock>;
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
const COOLDOWN_MS = 4000;
const MAX_HINT_LENGTH = 280;

/** What gets written to disk: the room with its scenario reduced to an id. */
type Saved = Omit<Room, 'scenario'> & { scenarioId: string };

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
        chapterAtMs: 0,
        game: null,
        pager: [],
        stepId: '',
        stepSinceMs: 0,
        wrongOnStep: 0,
        cooldownUntil: 0,
        locks: {},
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
    const scenario = this.module(room);
    const seed = randomInt(1, 2 ** 31);
    room.teams.forEach((team, teamIndex) => {
      team.game = scenario.createTeam({ teamIndex, seed });
      team.stepId = scenario.progress(team.game).stepId;
    });
    room.status = 'running';
    room.startedAt = this.now();
    for (const team of room.teams) for (const text of scenario.openingPager) this.page(room, team, 'archive', text);
  }

  /** Validate and apply one team action. The only way a team makes progress. */
  act(room: Room, teamId: string, action: unknown): ActionOutcome {
    if (room.status !== 'running') throw new RoomError('wrong_status');
    const team = this.team(room, teamId);
    if (!team.game) throw new RoomError('wrong_status');
    if (this.now() < team.cooldownUntil) throw new RoomError('cooldown');
    const scenario = this.module(room);
    const device = scenario.deviceOf?.(action) ?? null;
    const held = device ? team.locks?.[device] : undefined;
    if (held && held.untilMs > this.elapsed(room)) throw new RoomError('locked');
    const outcome = scenario.act(team.game, action);
    if (outcome.lock) {
      const { device: d, label, ms } = outcome.lock;
      const prev = (team.locks ??= {})[d];
      // Locks add up: a new one starts where the current one ends.
      const from = Math.max(this.elapsed(room), prev?.untilMs ?? 0);
      team.locks[d] = { device: d, label, untilMs: from + ms, count: (prev?.count ?? 0) + 1 };
    }
    if (!outcome.correct) {
      team.wrongOnStep += 1;
      team.cooldownUntil = this.now() + COOLDOWN_MS;
    }
    for (const text of outcome.pager ?? []) this.page(room, team, 'archive', text);
    const step = scenario.progress(team.game).stepId;
    if (step !== team.stepId) {
      team.stepId = step;
      team.stepSinceMs = this.elapsed(room);
      team.wrongOnStep = 0;
      team.cooldownUntil = 0;
    }
    if (outcome.lost) this.eliminate(room, team.id);
    else if (outcome.chapterCompleted) this.advance(room, team.id, outcome.penaltyMs);
    return outcome;
  }

  hint(room: Room, teamId: string, text: string) {
    if (room.status !== 'running' && room.status !== 'paused') throw new RoomError('wrong_status');
    const clean = text.trim().slice(0, MAX_HINT_LENGTH);
    if (!clean) throw new RoomError('bad_request');
    const team = this.team(room, teamId);
    this.page(room, team, 'hint', clean);
    team.hintsUsed += 1;
  }

  teamPrivate(room: Room, teamId: string): TeamPrivate {
    const team = this.team(room, teamId);
    const view = team.game ? this.module(room).view(team.game) : null;
    return { view, pager: team.pager };
  }

  monitor(room: Room): TeamMonitor[] {
    return room.teams.map((t) => {
      const p = t.game ? this.module(room).progress(t.game) : null;
      return {
        teamId: t.id,
        label: p?.label ?? '',
        hints: p?.hints ?? [],
        stepId: p?.stepId ?? '',
        answers: t.game ? (this.module(room).answers?.(t.game) ?? []) : [],
        stepSinceMs: t.stepSinceMs,
        wrongOnStep: t.wrongOnStep,
        pager: t.pager,
      };
    });
  }

  serialize(): string {
    const rooms: Saved[] = [...this.rooms.values()].map(({ scenario, ...room }) => ({ ...room, scenarioId: scenario.id }));
    return JSON.stringify(rooms);
  }

  /** Reload rooms saved by serialize(). Unknown or no-longer-playable scenarios are dropped. */
  restore(json: string) {
    for (const { scenarioId, ...saved } of JSON.parse(json) as Saved[]) {
      const scenario = findScenario(scenarioId);
      if (!isPlayable(scenario)) continue;
      const teams = saved.teams.map((t) => ({ ...t, connected: false, locks: t.locks ?? {} }));
      this.rooms.set(saved.code, { ...saved, teams, scenario });
    }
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
  advance(room: Room, teamId: string, penaltyMs = 0) {
    if (room.status !== 'running') throw new RoomError('wrong_status');
    const team = this.team(room, teamId);
    if (team.finishedAtMs != null) return;
    team.chapter = Math.min(team.chapter + 1, room.scenario.chapterCount);
    team.chapterAtMs = this.elapsed(room);
    if (team.chapter === room.scenario.chapterCount) {
      team.finishedAtMs = this.elapsed(room) + penaltyMs;
      // A scenario with a time-up ending stops everyone else the moment a team wins.
      const scenario = this.module(room);
      if (scenario.timeUp) {
        for (const other of room.teams) {
          if (other === team || !other.deviceToken || !other.game || other.finishedAtMs != null) continue;
          scenario.timeUp(other.game);
          other.lost = true;
          other.finishedAtMs = this.elapsed(room);
        }
      }
      this.settle(room);
    }
  }

  /** A team's run ends in defeat. */
  eliminate(room: Room, teamId: string) {
    if (room.status !== 'running') throw new RoomError('wrong_status');
    const team = this.team(room, teamId);
    if (team.finishedAtMs != null) return;
    team.lost = true;
    team.finishedAtMs = this.elapsed(room);
    this.settle(room);
  }

  /** The winner is the surviving finisher with the lowest time; the room ends when nobody is still playing. */
  private settle(room: Room) {
    // A penalised finish can be overtaken.
    const winners = room.teams.filter((t) => t.finishedAtMs != null && !t.lost).sort((a, b) => a.finishedAtMs! - b.finishedAtMs!);
    room.winnerTeamId = winners[0]?.id ?? null;
    if (room.teams.filter((t) => t.deviceToken).every((t) => t.finishedAtMs != null)) this.end(room);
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
        lost: !!t.lost,
        hintsUsed: t.hintsUsed,
        chapterAtMs: t.chapterAtMs,
        locks: Object.values(t.locks ?? {}),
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

  private module(room: Room) {
    const m = serverModules[room.scenario.id];
    if (!m) throw new RoomError('scenario_unavailable');
    return m;
  }

  private page(room: Room, team: Team, from: PagerMessage['from'], text: string) {
    team.pager.push({ id: team.pager.length + 1, atMs: this.elapsed(room), from, text });
  }

  private freshCode(): string {
    for (;;) {
      const bytes = randomBytes(5);
      const code = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
      if (!this.rooms.has(code)) return code;
    }
  }
}
