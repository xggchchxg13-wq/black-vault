import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blackVault, type TeamState } from '@bv/scenario-black-vault/server';
import type { BlackVaultView } from '../../../scenarios/black-vault/shared.ts';
import { lamps, walk } from '../../../scenarios/black-vault/server/chapter4.ts';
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
      const right = t.finale.ledger.filter((x) => x.to === t.tapes.number && x.date === `${t.tapes.day + 1}.10.95`);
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
  // The other team finishes later but honestly; the first team had it right too, so it still wins.
  now += 60_000;
  for (const step of [...chapter1, ...chapter2, ...chapter3, ...finish]) assert.equal(store.act(room, 't2', step(b)).correct, true);
  assert.equal(store.act(room, 't2', { type: 'send', to: 'handler' }).correct, true);
  assert.ok(room.teams[1]!.finishedAtMs! >= 600_000);
  assert.equal(room.winnerTeamId, 't1');
  assert.equal(room.status, 'finished');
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

test('solo mode skips to any chapter, and real rooms cannot be skipped', () => {
  const store = new RoomStore();
  const solo = store.createSolo('black-vault');
  assert.equal(solo.status, 'running');
  for (let chapter = 1; chapter <= 7; chapter++) {
    store.jump(solo, chapter);
    assert.equal(solo.teams[0]!.chapter, chapter - 1);
  }
  store.skip(solo);
  assert.equal((solo.teams[0]!.game as TeamState).step, 'choice');
  assert.throws(() => store.skip(solo), (e) => e instanceof RoomError && e.code === 'wrong_status');
  const real = store.create('black-vault', 2);
  assert.throws(() => store.skip(real), (e) => e instanceof RoomError && e.code === 'not_authorized');
  assert.throws(() => store.jump(real, 3), (e) => e instanceof RoomError && e.code === 'not_authorized');
});

test('solutions are sent to solo rooms only, for every step', () => {
  const store = new RoomStore();
  const solo = store.createSolo('black-vault');
  for (let n = 0; n < 40 && (solo.teams[0]!.game as TeamState).step !== 'choice'; n++) {
    assert.ok(store.teamPrivate(solo, 't1').solution!.length, (solo.teams[0]!.game as TeamState).step);
    store.skip(solo);
  }
  assert.equal((solo.teams[0]!.game as TeamState).step, 'choice');
  const real = store.create('black-vault', 2);
  store.claimTeam(real, 't1');
  store.claimTeam(real, 't2');
  store.start(real);
  assert.equal(store.teamPrivate(real, 't1').solution, undefined);
});
