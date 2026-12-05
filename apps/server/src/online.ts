// The same game over plain request/response, for hosting without a long-running server (Supabase).
// Every request loads one room, runs it through RoomStore and saves it back only if nobody else did first.
import type { PublicRoom, TeamMonitor, TeamPrivate } from '@bv/engine';
import { normalizeCode } from '@bv/engine';
import { RoomError, RoomStore, type Room } from './rooms.ts';

/** A device counts as connected if it asked for news this recently. */
export const SEEN_MS = 12_000;

export interface OnlineDb {
  load(code: string): Promise<{ state: unknown; version: number } | null>;
  /** False if the code is already taken. */
  insert(code: string, state: unknown): Promise<boolean>;
  /** Saves only if the stored version is still `version`. */
  update(code: string, state: unknown, version: number): Promise<boolean>;
  touch(code: string, teamId: string, at: number): Promise<void>;
  seen(code: string): Promise<Record<string, number>>;
  /** Drop rooms nobody has changed for a day. */
  sweep(): Promise<void>;
}

export interface Auth {
  code: string;
  role: 'host' | 'team' | 'screen';
  token?: string;
}

export interface OnlineRequest {
  event: string;
  payload?: Record<string, unknown>;
  auth?: Auth;
}

export interface Snapshot {
  version: number;
  room: PublicRoom;
  priv?: TeamPrivate;
  monitor?: TeamMonitor[];
}

export interface OnlineReply {
  ack: Record<string, unknown> & { ok: boolean };
  snapshot?: Snapshot;
}

/** What a request does to a loaded room: who is asking afterwards, extra ack fields, and whether to save. */
interface Step {
  as?: Auth;
  extra?: Record<string, unknown>;
  save?: boolean;
}

function asHost(store: RoomStore, room: Room, auth?: Auth) {
  if (auth?.role !== 'host') throw new RoomError('not_authorized');
  store.assertHost(room, auth.token ?? '');
}

function run(store: RoomStore, room: Room, { event, payload = {}, auth }: OnlineRequest): Step {
  const str = (key: string) => String(payload[key] ?? '');
  const hostDoes = (fn: () => void): Step => {
    asHost(store, room, auth);
    fn();
    return { as: auth, save: true };
  };
  switch (event) {
    case 'room:peek':
      return { extra: { room: store.toPublic(room) } };
    case 'sync':
      if (auth?.role === 'host') asHost(store, room, auth);
      if (auth?.role === 'team') store.teamByToken(room, auth.token ?? '');
      return { as: auth };
    case 'host:attach':
      store.assertHost(room, str('hostToken'));
      return { as: { code: room.code, role: 'host', token: str('hostToken') } };
    case 'screen:attach':
      return { as: { code: room.code, role: 'screen' } };
    case 'team:attach': {
      const team = store.teamByToken(room, str('deviceToken'));
      return { as: { code: room.code, role: 'team', token: team.deviceToken! }, extra: { teamId: team.id } };
    }
    case 'team:claim': {
      const team = store.claimTeam(room, str('teamId'));
      return {
        as: { code: room.code, role: 'team', token: team.deviceToken! },
        extra: { deviceToken: team.deviceToken, teamId: team.id },
        save: true,
      };
    }
    case 'team:action': {
      if (auth?.role !== 'team') throw new RoomError('not_authorized');
      const team = store.teamByToken(room, auth.token ?? '');
      return { as: auth, extra: { outcome: store.act(room, team.id, payload.action) }, save: true };
    }
    case 'host:start':
      return hostDoes(() => store.start(room));
    case 'host:pause':
      return hostDoes(() => store.pause(room));
    case 'host:resume':
      return hostDoes(() => store.resume(room));
    case 'host:end':
      return hostDoes(() => store.end(room));
    case 'host:release-team':
      return hostDoes(() => void store.releaseTeam(room, str('teamId')));
    case 'host:hint':
      return hostDoes(() => store.hint(room, str('teamId'), str('text')));
    default:
      throw new RoomError('bad_request');
  }
}

const serialized = (store: RoomStore): unknown => JSON.parse(store.serialize())[0];

async function snapshot(db: OnlineDb, store: RoomStore, room: Room, version: number, as: Auth, now: number): Promise<Snapshot> {
  const team = as.role === 'team' ? store.teamByToken(room, as.token ?? '') : null;
  if (team) await db.touch(room.code, team.id, now);
  const seen = await db.seen(room.code);
  for (const t of room.teams) t.connected = !!t.deviceToken && now - (seen[t.id] ?? 0) < SEEN_MS;
  return {
    version,
    room: store.toPublic(room),
    ...(team && { priv: store.teamPrivate(room, team.id) }),
    ...(as.role === 'host' && { monitor: store.monitor(room) }),
  };
}

async function createRoom(db: OnlineDb, payload: Record<string, unknown>, now: () => number): Promise<OnlineReply> {
  await db.sweep();
  for (let i = 0; i < 5; i++) {
    const store = new RoomStore(now);
    const room = store.create(String(payload.scenarioId ?? ''), Number(payload.teamCount));
    if (!(await db.insert(room.code, serialized(store)))) continue;
    const as: Auth = { code: room.code, role: 'host', token: room.hostToken };
    return { ack: { ok: true, code: room.code, hostToken: room.hostToken }, snapshot: await snapshot(db, store, room, 0, as, now()) };
  }
  return { ack: { ok: false, error: 'bad_request' } };
}

export async function handleOnline(db: OnlineDb, request: OnlineRequest, now: () => number = Date.now): Promise<OnlineReply> {
  try {
    const payload = request.payload ?? {};
    if (request.event === 'server:info') return { ack: { ok: true, lanHost: null } };
    if (request.event === 'room:create') return await createRoom(db, payload, now);

    const code = normalizeCode(String(payload.code ?? request.auth?.code ?? ''));
    // Several teams share one row: on a clash, reread and apply the request again.
    for (let attempt = 0; attempt < 8; attempt++) {
      const saved = await db.load(code);
      if (!saved) throw new RoomError('room_not_found');
      const store = new RoomStore(now);
      store.restore(JSON.stringify([saved.state]));
      const room = store.get(code);
      const step = run(store, room, request);
      let { version } = saved;
      if (step.save) {
        if (!(await db.update(code, serialized(store), version))) continue;
        version += 1;
      }
      return {
        ack: { ok: true, ...step.extra },
        ...(step.as && { snapshot: await snapshot(db, store, room, version, step.as, now()) }),
      };
    }
    return { ack: { ok: false, error: 'bad_request' } };
  } catch (err) {
    if (err instanceof RoomError) return { ack: { ok: false, error: err.code } };
    console.error(err);
    return { ack: { ok: false, error: 'bad_request' } };
  }
}

/** For tests and local trials. */
export function memoryDb(): OnlineDb {
  const rooms = new Map<string, { state: unknown; version: number }>();
  const seen = new Map<string, Record<string, number>>();
  return {
    load: async (code) => structuredClone(rooms.get(code) ?? null),
    insert: async (code, state) => !rooms.has(code) && !!rooms.set(code, { state: structuredClone(state), version: 0 }),
    update: async (code, state, version) => {
      if (rooms.get(code)?.version !== version) return false;
      rooms.set(code, { state: structuredClone(state), version: version + 1 });
      return true;
    },
    touch: async (code, teamId, at) => void seen.set(code, { ...seen.get(code), [teamId]: at }),
    seen: async (code) => seen.get(code) ?? {},
    sweep: async () => {},
  };
}
