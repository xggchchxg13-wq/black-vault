import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blackVault, type TeamState } from '@bv/scenario-black-vault/server';
import { RoomError, RoomStore } from './rooms.ts';

const solve = {
  cipher: (s: TeamState) => ({ type: 'cipher', word: s.keyWord }),
  collate: (s: TeamState) => ({ type: 'collate', order: s.order }),
  pickBook: (s: TeamState) => ({ type: 'pickBook', bookId: s.targetBook }),
  unlock: (s: TeamState) => ({ type: 'unlock', word: s.drawerWord }),
};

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
    ['collate', 'shelf', 'book', 'drawer'],
  );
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
  for (const step of [solve.cipher, solve.collate, solve.pickBook, solve.unlock]) {
    assert.equal(store.act(room, 't1', step(a)).correct, true);
  }
  assert.equal(room.teams[0]!.chapter, 1);
  assert.equal(room.teams[1]!.chapter, 0);
  assert.equal(room.teams[0]!.pager.length, 2);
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
