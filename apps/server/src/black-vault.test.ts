import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blackVault, type TeamState } from '@bv/scenario-black-vault/server';
import type { BlackVaultView } from '../../../scenarios/black-vault/shared.ts';
import { ROUTE_AIM, ROUTE_SLACK, fewestPresses, lamps, route as routeLength, walk } from '../../../scenarios/black-vault/server/chapter4.ts';
import { LOCK_MS } from '../../../scenarios/black-vault/server/finale.ts';
import type { Point } from '../../../scenarios/black-vault/shared.ts';
import { RoomError, RoomStore } from './rooms.ts';

const solve = {
  cipher: (s: TeamState) => ({ type: 'cipher', word: s.keyWord }),
  collate: (s: TeamState) => ({ type: 'collate', order: s.order }),
  pickBook: (s: TeamState) => ({ type: 'pickBook', bookId: s.targetBook }),
  unlock: (s: TeamState) => ({ type: 'unlock', word: s.drawerWord }),
  tags: (s: TeamState) => ({ type: 'tags', owners: Object.fromEntries(s.night.owners.map((o, i) => [`p${i + 1}`, o])) }),
  pin: (s: TeamState) => ({ type: 'pin', pin: s.night.pin }),
  t9: (s: TeamState) => ({ type: 't9', word: s.night.t9Word }),
  tap: (s: TeamState) => ({ type: 'tap', word: s.night.tapWord }),
  timeline: (s: TeamState) => ({ type: 'timeline', order: s.night.order }),
};
const tapes = {
  cassette: (s: TeamState) => ({ type: 'cassette', id: s.tapes.target }),
  splice: (s: TeamState) => ({ type: 'splice', order: s.tapes.order }),
  deck: (s: TeamState) => ({ type: 'deck', speed: s.tapes.speed, reversed: s.tapes.reversed, hiss: s.tapes.hiss }),
  number: (s: TeamState) => ({ type: 'number', number: s.tapes.number }),
};
const chapter3 = [tapes.cassette, tapes.splice, tapes.deck, tapes.number];
/** Shortest path over the basement floor, as U/D/L/R moves. */
function route(map: string[], from: Point, to: Point): string {
  const queue: [Point, string][] = [[from, '']];
  const seen = new Set([`${from.x},${from.y}`]);
  for (const [at, path] of queue) {
    if (at.x === to.x && at.y === to.y) return path;
    for (const m of 'UDLR') {
      const next = walk(map, at, m);
      if (next && !seen.has(`${next.x},${next.y}`)) {
        seen.add(`${next.x},${next.y}`);
        queue.push([next, path + m]);
      }
    }
  }
  throw new Error('unreachable');
}
function fuseSolution(switches: boolean[]): boolean[] {
  for (let mask = 0; mask < 64; mask++) {
    const presses = switches.map((_, i) => Boolean(mask & (1 << i)));
    if (lamps(switches.map((v, i) => v !== presses[i])).every(Boolean)) return presses;
  }
  throw new Error('unsolvable');
}
const page = (i: number) => (s: TeamState) => ({ type: 'pickup', page: i, path: route(s.cellar.map, s.cellar.pos, s.cellar.spots[i]!) });
const later = {
  page0: page(0),
  page1: page(1),
  page2: page(2),
  door: (s: TeamState) => ({ type: 'door', code: s.cellar.code }),
  power: (s: TeamState) => ({ type: 'power', presses: fuseSolution(s.cellar.switches) }),
  login: (s: TeamState) => ({ type: 'login', password: s.finale.password }),
  flag: (s: TeamState) => ({ type: 'flag', reference: s.finale.reference }),
  kill: (s: TeamState) => ({ type: 'kill', pid: s.finale.mole }),
  board: (s: TeamState) => ({ type: 'board', links: s.finale.links }),
  vault: (s: TeamState) => ({ type: 'vault', code: s.finale.code }),
};
const finish = Object.values(later);
const chapter1 = [solve.cipher, solve.collate, solve.pickBook, solve.unlock];
const chapter2 = [solve.tags, solve.pin, solve.t9, solve.tap, solve.timeline];

test('every team in a room gets different answers, and pinholes spell the drawer word', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const teams = Array.from({ length: 6 }, (_, teamIndex) => blackVault.createTeam({ teamIndex, seed }));
    for (const key of ['keyWord', 'drawerWord', 'shift'] as const) {
      assert.equal(new Set(teams.map((t) => t[key])).size, 6, `${key} repeats for seed ${seed}`);
    }
    for (const t of teams) {
      const message = t.pages.map((p) => p.holes.map((i) => p.text[i]!.toUpperCase()).join('')).join('');
      assert.equal(message, `WHOSENTYOUOPENWITH${t.drawerWord}`);
      assert.ok(t.targetBook);
    }
    for (const key of ['owners', 'pin', 't9Word', 'tapWord', 'grid'] as const) {
      assert.equal(new Set(teams.map((t) => String(t.night[key]))).size, 6, `${key} repeats for seed ${seed}`);
    }
    for (const t of teams) {
      // Tap code must read back to the word, and trusting the phone clocks must give the wrong order.
      const { calls } = (blackVault.view({ ...t, step: 'tap' }) as BlackVaultView).tap!;
      const { grid, tapWord, cards, order } = t.night;
      const read = [...tapWord].map((_, i) => grid[(calls[2 * i]! - 1) * 5 + calls[2 * i + 1]! - 1]).join('');
      assert.equal(read, tapWord);
      assert.notDeepEqual(cards.map((c) => c.id), order);
      // The card must single out one cassette, dated by the watchmaker's offset, and the splice must have one solution.
      const { cassettes, target, card, legend, pieces, order: splice, number } = t.tapes;
      assert.equal(new Set(cassettes.map((c) => `${c.date}${c.side}${c.shape}`)).size, 8);
      const found = cassettes.find((c) => c.id === target)!;
      const day = 33 - t.night.fast;
      assert.equal(found.date, `${day}.10`);
      assert.ok(card[2]!.includes(found.side));
      assert.equal(legend.length, 4);
      const joined = splice.map((id) => pieces.find((p) => p.id === id)!.points);
      joined.slice(1).forEach((p, i) => assert.equal(p[0], joined[i]!.at(-1)));
      assert.equal(new Set([joined[0]![0], ...joined.map((p) => p.at(-1))]).size, 8);
      assert.match(number, /^\d{7}$/);
    }
    for (const t of teams) {
      const { map, spots, door, plaques, code, switches } = t.cellar;
      for (const p of [...spots, door, ...plaques]) route(map, { x: 1, y: 1 }, p);
      assert.equal(new Set([...spots, door, ...plaques].map((p) => `${p.x},${p.y}`)).size, 8);
      assert.deepEqual(plaques.map((p) => p.count).sort(), [...code].map(Number).sort());
      fuseSolution(switches);
      const right = t.finale.ledger.filter((x) => x.to === t.tapes.number && x.date === `${t.tapes.day}.10.95`);
      assert.deepEqual(right.map((x) => x.ref), [t.finale.reference]);
      assert.deepEqual(t.finale.sessions.filter((x) => x.ext === t.tapes.number.slice(-3)).map((x) => x.pid), [t.finale.mole]);
      assert.equal(Object.keys(t.finale.links).length, 4);
    }
    for (const key of ['password', 'code'] as const) {
      assert.equal(new Set(teams.map((t) => t.finale[key])).size, 6, `${key} repeats for seed ${seed}`);
    }
    assert.equal(new Set(teams.map((t) => t.cellar.code)).size, 6);
    for (const key of ['speed', 'hiss', 'number'] as const) {
      assert.equal(new Set(teams.map((t) => t.tapes[key])).size, 6, `${key} repeats for seed ${seed}`);
    }
  }
});

test('views never leak what is not unlocked, or any answer', () => {
  const s = blackVault.createTeam({ teamIndex: 0, seed: 42 });
  const first = blackVault.view(s);
  const json = JSON.stringify(first);
  assert.ok(!json.includes(s.keyWord));
  assert.ok(!json.includes(s.drawerWord));
  assert.ok(!json.includes(s.targetBook));
  assert.deepEqual(
    Object.entries(first as object).filter(([, v]) => v === null).map(([k]) => k),
    ['collate', 'shelf', 'book', 'drawer', 'phones', 'alarm', 't9', 'tap', 'timeline', 'reveal', 'cassette', 'splice', 'deck', 'dialled', 'meeting', 'basement', 'fuses', 'login', 'terminal', 'board', 'vault', 'ending'],
  );
  for (const step of chapter1) blackVault.act(s, step(s));
  const tagging = blackVault.view(s) as BlackVaultView;
  assert.ok(tagging.phones!.list.every((p) => p.owner === null));
  assert.equal(tagging.alarm, null);
  for (const step of [solve.tags, solve.pin]) blackVault.act(s, step(s));
  const typing = JSON.stringify(blackVault.view(s));
  assert.ok(!typing.includes(s.night.t9Word));
  assert.ok(!typing.includes(s.night.tapWord));
  assert.equal((blackVault.view(s) as BlackVaultView).tap, null);
  blackVault.act(s, solve.t9(s));
  assert.ok(!JSON.stringify(blackVault.view(s)).includes(s.night.tapWord));
});

test('steps cannot be skipped; wrong answers trigger a cooldown; the last lock clears the chapter', () => {
  let now = 1000;
  const store = new RoomStore(() => now);
  const room = store.create('black-vault', 2);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  const a = room.teams[0]!.game as TeamState;
  const b = room.teams[1]!.game as TeamState;

  assert.equal(store.act(room, 't1', solve.unlock(a)).correct, false);
  assert.throws(() => store.act(room, 't1', solve.cipher(a)), (e) => e instanceof RoomError && e.code === 'cooldown');
  now += 5000;
  assert.equal(store.act(room, 't1', solve.cipher(b)).correct, false, "another team's answer is useless");
  now += 5000;
  for (const step of chapter1) assert.equal(store.act(room, 't1', step(a)).correct, true);
  assert.equal(room.teams[0]!.chapter, 1);
  assert.equal(room.teams[1]!.chapter, 0);
  assert.equal(room.teams[0]!.pager.length, 2);
  assert.equal(store.act(room, 't1', solve.timeline(a)).correct, false, 'chapter 2 cannot be skipped');
  now += 5000;
  for (const step of chapter2) assert.equal(store.act(room, 't1', step(a)).correct, true);
  assert.equal(room.teams[0]!.chapter, 2);
  assert.equal(room.teams[0]!.pager.length, 3);
  assert.equal(store.act(room, 't1', tapes.number(a)).correct, false, 'chapter 3 cannot be skipped');
  now += 5000;
  for (const step of chapter3) assert.equal(store.act(room, 't1', step(a)).correct, true);
  assert.equal(room.teams[0]!.chapter, 3);
  assert.equal(room.teams[0]!.pager.length, 4);
  assert.equal(store.act(room, 't1', later.vault(a)).correct, false, 'the vault cannot be skipped to');
  now += 5000;
  for (const step of finish) assert.equal(store.act(room, 't1', step(a)).correct, true);
  assert.equal(room.teams[0]!.chapter, 6);
  assert.equal(store.act(room, 't1', { type: 'send', to: 'director' }).correct, true);
  assert.equal(room.teams[0]!.chapter, 7);
  assert.equal(room.winnerTeamId, 't1');
  // The moment t1 wins, time is up for t2: it is out, and sees the late ending.
  assert.equal(room.teams[1]!.lost, true);
  assert.equal(room.status, 'finished');
  assert.equal((store.teamPrivate(room, 't2').view as BlackVaultView).ending?.to, 'late');
});

test('a wrong call locks that device for five minutes of game time; locks add up and survive a restart', () => {
  let now = 1_000_000;
  const store = new RoomStore(() => now);
  const room = store.create('black-vault', 2);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  const team = room.teams[0]!;
  const s = team.game as TeamState;
  const locked = (e: unknown) => e instanceof RoomError && e.code === 'locked';
  assert.equal(store.act(room, 't1', { type: 'obey' }).correct, false);
  assert.equal(team.locks?.computer, undefined, 'obeying only counts during the trace');
  s.step = 'trace';
  team.cooldownUntil = 0;
  assert.equal(store.act(room, 't1', { type: 'obey' }).correct, false);
  assert.equal(team.lost, undefined);
  assert.equal(s.step, 'trace');
  assert.equal(team.locks!.computer!.untilMs, store.elapsed(room) + LOCK_MS);
  // The computer refuses everything; other devices are untouched.
  team.cooldownUntil = 0;
  assert.throws(() => store.act(room, 't1', { type: 'kill', pid: s.finale.mole }), locked);
  // A pause freezes the lock.
  store.pause(room);
  now += 60 * 60_000;
  store.resume(room);
  assert.throws(() => store.act(room, 't1', { type: 'kill', pid: s.finale.mole }), locked);
  // A restart keeps it.
  const copy = new RoomStore(() => now);
  copy.restore(store.serialize());
  const again = copy.get(room.code);
  assert.throws(() => copy.act(again, 't1', { type: 'kill', pid: s.finale.mole }), locked);
  // When the time is up, the computer works again.
  now += LOCK_MS;
  assert.equal(store.act(room, 't1', { type: 'kill', pid: s.finale.mole }).correct, true);
  // Two faxes to the handler stack up on the fax.
  s.step = 'choice';
  team.chapter = 6;
  team.cooldownUntil = 0;
  const at = store.elapsed(room);
  assert.equal(store.act(room, 't1', { type: 'send', to: 'handler' }).correct, false);
  now += 60_000;
  team.cooldownUntil = 0;
  assert.throws(() => store.act(room, 't1', { type: 'send', to: 'handler' }), locked);
  now += LOCK_MS;
  team.cooldownUntil = 0;
  assert.equal(store.act(room, 't1', { type: 'send', to: 'handler' }).correct, false);
  assert.equal(team.locks!.fax!.count, 2);
  assert.ok(team.locks!.fax!.untilMs >= at + 2 * LOCK_MS);
  assert.equal(store.toPublic(room).teams[0]!.locks.length, 2);
  now += 2 * LOCK_MS;
  team.cooldownUntil = 0;
  const finish = store.elapsed(room);
  assert.equal(store.act(room, 't1', { type: 'send', to: 'director' }).correct, true);
  // No time is added at the end: the lock already cost the team real time.
  assert.equal(team.finishedAtMs, finish);
  assert.equal(room.winnerTeamId, 't1');
  assert.equal(room.teams[1]!.lost, true);
});

test('old saves with a handler or obeyed ending show the time-up ending', () => {
  const store = new RoomStore();
  const room = store.create('black-vault', 2);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  const s = room.teams[0]!.game as TeamState;
  (s.finale as { sentTo: string }).sentTo = 'obeyed';
  s.step = 'done';
  delete (room.teams[0] as { locks?: unknown }).locks;
  const copy = new RoomStore();
  copy.restore(store.serialize());
  const view = copy.teamPrivate(copy.get(room.code), 't1').view as BlackVaultView;
  assert.equal(view.ending?.to, 'late');
  assert.deepEqual(copy.toPublic(copy.get(room.code)).teams[0]!.locks, []);
});

test('rooms survive a restart', () => {
  const store = new RoomStore();
  const room = store.create('black-vault', 2);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  store.hint(room, 't1', 'بصّوا على العجلة');
  const next = new RoomStore();
  next.restore(store.serialize());
  const again = next.get(room.code);
  assert.equal(again.status, 'running');
  assert.deepEqual(next.teamPrivate(again, 't1'), store.teamPrivate(room, 't1'));
  assert.equal(again.teams[0]!.hintsUsed, 1);
});

test('every team gets the same amount of work in the basement and on the fuse panel', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (let teamIndex = 0; teamIndex < 6; teamIndex++) {
      const { cellar } = blackVault.createTeam({ teamIndex, seed: seed * 7919 });
      const length = routeLength(cellar.map, { x: 1, y: 1 }, cellar.spots, [...cellar.plaques, cellar.door]);
      assert.ok(Math.abs(length - ROUTE_AIM) <= ROUTE_SLACK, `route ${length} for seed ${seed}, team ${teamIndex}`);
      assert.ok([3, 4].includes(fewestPresses(cellar.switches)));
    }
  }
});

test("only the Handler's extension appears anywhere inside the account number", () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (let teamIndex = 0; teamIndex < 6; teamIndex++) {
      const t = blackVault.createTeam({ teamIndex, seed: seed * 7919 });
      const inside = t.finale.sessions.filter((s) => t.tapes.number.includes(s.ext)).map((s) => s.pid);
      assert.deepEqual(inside, [t.finale.mole]);
    }
  }
});

test('every pocket watch stops early in the hour, and never on a decoy alarm', () => {
  for (let teamIndex = 0; teamIndex < 6; teamIndex++) {
    const t = blackVault.createTeam({ teamIndex, seed: 4242 });
    const minutes = Number(t.night.pin.slice(2));
    assert.ok(minutes >= 5 && minutes <= 25, t.night.pin);
    assert.equal(t.night.alarms.filter((a) => a === `${t.night.pin.slice(0, 2)}:${t.night.pin.slice(2)}`).length, 1);
  }
});
