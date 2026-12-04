import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { Server, type Socket } from 'socket.io';
import type { Ack, ClientToServer, ServerToClient } from '@bv/engine';
import { normalizeCode } from '@bv/engine';
import { RoomError, RoomStore, type Room } from './rooms.ts';
import { serveStatic } from './static.ts';
import { createSaveFile } from './persist.ts';

interface SocketData {
  code?: string;
  role?: 'host' | 'team' | 'screen';
  teamId?: string;
}

type IO = Server<ClientToServer, ServerToClient, {}, SocketData>;
type Sock = Socket<ClientToServer, ServerToClient, {}, SocketData>;

const DEV = !process.argv.includes('--production') && process.env.NODE_ENV !== 'production';
// In dev the web server owns PORT (Vite proxies to us on 4000); in production we serve everything on PORT.
const PORT = Number((DEV ? process.env.GAME_PORT : process.env.PORT) ?? 4000);

const store = new RoomStore();
const saveFile = createSaveFile(store);
const http = createServer(DEV ? undefined : serveStatic);
const io: IO = new Server(http, {
  // Reconnection is handled by clients re-attaching with their stored token on every connect.
  cors: DEV ? { origin: true } : undefined,
});

/** Sockets currently attached to each team, so a team is "connected" while any of its tabs is. */
const teamSockets = new Map<string, Set<string>>();
const teamKey = (code: string, teamId: string) => `${code}:${teamId}`;

const channel = (code: string) => `room:${code}`;

const hostChannel = (code: string) => `host:${code}`;
const teamChannel = (code: string, teamId: string) => `team:${code}:${teamId}`;

/** Push fresh state to everyone, each audience seeing only its own slice, then save. */
function broadcast(room: Room) {
  io.to(channel(room.code)).emit('room:state', store.toPublic(room));
  io.to(hostChannel(room.code)).emit('host:monitor', store.monitor(room));
  for (const t of room.teams) {
    io.to(teamChannel(room.code, t.id)).emit('team:private', store.teamPrivate(room, t.id));
  }
  saveFile.schedule();
}

/** Run a handler, translating RoomError into a typed ack. Never leaks stack traces to clients. */
function handle<T extends object>(ack: unknown, fn: () => T | void) {
  const reply = typeof ack === 'function' ? (ack as (r: Ack<T>) => void) : () => {};
  try {
    reply({ ok: true, ...(fn() ?? ({} as T)) });
  } catch (err) {
    if (err instanceof RoomError) reply({ ok: false, error: err.code });
    else {
      console.error(err);
      reply({ ok: false, error: 'bad_request' });
    }
  }
}

function hostRoom(socket: Sock): Room {
  const { code, role } = socket.data;
  if (!code || role !== 'host') throw new RoomError('not_authorized');
  return store.get(code);
}

function leaveChannels(socket: Sock) {
  for (const name of socket.rooms) if (name !== socket.id) socket.leave(name);
}

function detach(socket: Sock) {
  const { code, role, teamId } = socket.data;
  if (!code) return;
  leaveChannels(socket);
  if (role === 'team' && teamId) {
    const key = teamKey(code, teamId);
    const set = teamSockets.get(key);
    set?.delete(socket.id);
    if (set && set.size === 0) {
      teamSockets.delete(key);
      try {
        const room = store.get(code);
        const team = room.teams.find((t) => t.id === teamId);
        if (team) team.connected = false;
        broadcast(room);
      } catch {
        /* room already gone */
      }
    }
  }
  socket.data = {};
}

function attach(socket: Sock, room: Room, role: SocketData['role'], teamId?: string) {
  detach(socket);
  socket.data = { code: room.code, role, teamId };
  socket.join(channel(room.code));
  if (role === 'host') socket.join(hostChannel(room.code));
  if (role === 'team' && teamId) {
    const key = teamKey(room.code, teamId);
    if (!teamSockets.has(key)) teamSockets.set(key, new Set());
    teamSockets.get(key)!.add(socket.id);
    socket.join(teamChannel(room.code, teamId));
    const team = room.teams.find((t) => t.id === teamId);
    if (team) team.connected = true;
  }
  broadcast(room);
}

io.on('connection', (socket: Sock) => {
  socket.on('room:create', (p, ack) =>
    handle(ack, () => {
      const room = store.create(String(p?.scenarioId ?? ''), Number(p?.teamCount));
      attach(socket, room, 'host');
      return { code: room.code, hostToken: room.hostToken };
    }),
  );

  socket.on('room:peek', (p, ack) =>
    handle(ack, () => ({ room: store.toPublic(store.get(normalizeCode(String(p?.code ?? '')))) })),
  );

  socket.on('host:attach', (p, ack) =>
    handle(ack, () => {
      const room = store.get(normalizeCode(String(p?.code ?? '')));
      store.assertHost(room, String(p?.hostToken ?? ''));
      attach(socket, room, 'host');
    }),
  );

  socket.on('screen:attach', (p, ack) =>
    handle(ack, () => {
      attach(socket, store.get(normalizeCode(String(p?.code ?? ''))), 'screen');
    }),
  );

  socket.on('team:claim', (p, ack) =>
    handle(ack, () => {
      const room = store.get(normalizeCode(String(p?.code ?? '')));
      const team = store.claimTeam(room, String(p?.teamId ?? ''));
      attach(socket, room, 'team', team.id);
      return { deviceToken: team.deviceToken!, teamId: team.id };
    }),
  );

  socket.on('team:attach', (p, ack) =>
    handle(ack, () => {
      const room = store.get(normalizeCode(String(p?.code ?? '')));
      const team = store.teamByToken(room, String(p?.deviceToken ?? ''));
      attach(socket, room, 'team', team.id);
      return { teamId: team.id };
    }),
  );

  const hostAction = (fn: (room: Room) => void) => (ack: unknown) =>
    handle(ack, () => {
      const room = hostRoom(socket);
      fn(room);
      broadcast(room);
    });

  socket.on('host:start', hostAction((r) => store.start(r)));
  socket.on('host:pause', hostAction((r) => store.pause(r)));
  socket.on('host:resume', hostAction((r) => store.resume(r)));
  socket.on('host:end', hostAction((r) => store.end(r)));

  socket.on('host:release-team', (p, ack) =>
    handle(ack, () => {
      const room = hostRoom(socket);
      const teamId = String(p?.teamId ?? '');
      store.releaseTeam(room, teamId);
      const key = teamKey(room.code, teamId);
      for (const id of teamSockets.get(key) ?? []) {
        const s = io.sockets.sockets.get(id);
        if (!s) continue;
        s.emit('team:released');
        leaveChannels(s);
        s.data = {};
      }
      teamSockets.delete(key);
      broadcast(room);
    }),
  );

  socket.on('host:hint', (p, ack) =>
    handle(ack, () => {
      const room = hostRoom(socket);
      store.hint(room, String(p?.teamId ?? ''), String(p?.text ?? ''));
      broadcast(room);
    }),
  );

  socket.on('team:action', (p, ack) =>
    handle(ack, () => {
      const { code, role, teamId } = socket.data;
      if (!code || role !== 'team' || !teamId) throw new RoomError('not_authorized');
      const room = store.get(code);
      const outcome = store.act(room, teamId, p?.action);
      broadcast(room);
      return { outcome };
    }),
  );

  // TEMPORARY solo test mode.
  socket.on('solo:create', (p, ack) =>
    handle(ack, () => {
      const room = store.createSolo(String(p?.scenarioId ?? ''));
      const team = room.teams[0]!;
      attach(socket, room, 'team', team.id);
      return { code: room.code, deviceToken: team.deviceToken! };
    }),
  );

  const soloAction = (ack: unknown, fn: (room: Room) => void) =>
    handle(ack, () => {
      const { code, role } = socket.data;
      if (!code || role !== 'team') throw new RoomError('not_authorized');
      const room = store.get(code);
      fn(room);
      broadcast(room);
    });
  socket.on('solo:skip', (ack) => soloAction(ack, (r) => store.skip(r)));
  socket.on('solo:jump', (p, ack) => soloAction(ack, (r) => store.jump(r, Number(p?.chapter))));

  socket.on('server:info', (ack) => handle(ack, () => ({ lanHost: lanAddress() })));

  socket.on('disconnect', () => detach(socket));
});

/** Best-guess Wi-Fi/Ethernet IPv4 of this machine, skipping virtual adapters (WSL, Hyper-V, VPNs). */
function lanAddress(): string | null {
  const candidates: { name: string; address: string }[] = [];
  for (const [name, addrs] of Object.entries(networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family === 'IPv4' && !a.internal) candidates.push({ name, address: a.address });
    }
  }
  const real = candidates.filter((c) => !/vEthernet|WSL|Hyper-V|VirtualBox|VMware|Tailscale|ZeroTier/i.test(c.name));
  const pick =
    real.find((c) => c.address.startsWith('192.168.')) ??
    real.find((c) => c.address.startsWith('10.')) ??
    real[0] ??
    candidates[0];
  return pick?.address ?? null;
}

setInterval(() => store.sweep(), 10 * 60 * 1000).unref();

http.listen(PORT, '0.0.0.0', () => {
  console.log(`game server on http://localhost:${PORT} (${DEV ? 'dev' : 'production'})`);
});
