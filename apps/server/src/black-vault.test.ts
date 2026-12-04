import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blackVault, type TeamState } from '@bv/scenario-black-vault/server';
import type { BlackVaultView } from '../../../scenarios/black-vault/shared.ts';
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
    ['collate', 'shelf', 'book', 'drawer', 'phones', 'alarm', 't9', 'tap', 'timeline', 'reveal'],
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
