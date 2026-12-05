// Stands in for the socket when the game runs on Supabase: requests are plain POSTs, and news arrives by asking for it.
// It raises the same events as the socket, so pages cannot tell the difference.
import { SUPABASE_FUNCTION, SUPABASE_KEY, SUPABASE_URL } from './online-config.ts';

type Listener = (data?: any) => void;
interface Auth {
  code: string;
  role: 'host' | 'team' | 'screen';
  token?: string;
}

const POLL_MS = 1500;
const listeners = new Map<string, Set<Listener>>();
const emit = (event: string, data?: unknown) => listeners.get(event)?.forEach((fn) => fn(data));

let auth: Auth | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let version = -1;
let last: Record<string, string> = {};

export const onlineSocket = {
  connected: true,
  on(event: string, fn: Listener) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)!.add(fn);
  },
  off(event: string, fn: Listener) {
    listeners.get(event)?.delete(fn);
    if (!listeners.get('room:state')?.size) leave();
  },
};

function leave() {
  auth = null;
  clearTimeout(timer);
}

function reachable(yes: boolean) {
  if (yes === onlineSocket.connected) return;
  onlineSocket.connected = yes;
  emit(yes ? 'connect' : 'disconnect');
}

/** Raise only what changed, so an idle poll does not redraw the game. */
function news(event: string, data: unknown, compare: unknown = data) {
  const text = JSON.stringify(compare);
  if (data === undefined || last[event] === text) return;
  last[event] = text;
  emit(event, data);
}

function apply(snapshot: any) {
  // A slow poll must not undo a newer answer.
  if (snapshot.version < version) return;
  version = snapshot.version;
  news('room:state', snapshot.room, { ...snapshot.room, serverNow: 0 });
  news('team:private', snapshot.priv);
  news('host:monitor', snapshot.monitor);
}

async function post(event: string, payload: unknown, as: Auth | null): Promise<any> {
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/${SUPABASE_FUNCTION}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      body: JSON.stringify({ event, payload, auth: as ?? undefined }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const reply = await res.json();
    reachable(true);
    return reply;
  } catch {
    reachable(false);
    return { ack: { ok: false, error: 'bad_request' } };
  }
}

function schedule() {
  clearTimeout(timer);
  if (!auth) return;
  timer = setTimeout(poll, document.hidden ? POLL_MS * 3 : POLL_MS);
}

async function poll() {
  const asked = auth;
  if (!asked) return;
  const reply = await post('sync', undefined, asked);
  if (auth !== asked) return;
  if (reply.snapshot) apply(reply.snapshot);
  else if (asked.role === 'team' && reply.ack.error === 'not_authorized') {
    leave();
    emit('team:released');
  }
  schedule();
}

const ATTACH: Record<string, (p: any, ack: any) => Auth> = {
  'room:create': (_, ack) => ({ code: ack.code, role: 'host', token: ack.hostToken }),
  'host:attach': (p) => ({ code: p.code, role: 'host', token: p.hostToken }),
  'screen:attach': (p) => ({ code: p.code, role: 'screen' }),
  'team:attach': (p) => ({ code: p.code, role: 'team', token: p.deviceToken }),
  'team:claim': (p, ack) => ({ code: p.code, role: 'team', token: ack.deviceToken }),
};

export async function onlineRequest(event: string, payload?: unknown): Promise<any> {
  const reply = await post(event, payload, auth);
  if (reply.ack.ok && ATTACH[event]) {
    auth = ATTACH[event](payload, reply.ack);
    version = -1;
    last = {};
  }
  if (reply.snapshot && auth) apply(reply.snapshot);
  if (reply.ack.ok) schedule();
  return reply.ack;
}
