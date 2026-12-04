import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomError, RoomStore } from './rooms.ts';

function setup() {
  let t = 1_000;
  const clock = { tick: (ms: number) => (t += ms) };
  const store = new RoomStore(() => t);
  return { store, clock };
}

const err = (code: string) => (e: unknown) => e instanceof RoomError && e.code === code;

test('coming-soon and unknown scenarios can never open a room', () => {
  const { store } = setup();
  assert.throws(() => store.create('case-02', 2), err('scenario_unavailable'));
  assert.throws(() => store.create('nope', 2), err('scenario_unavailable'));
});

test('team count is bounded by the scenario', () => {
  const { store } = setup();
  assert.throws(() => store.create('black-vault', 1), err('bad_request'));
  assert.throws(() => store.create('black-vault', 7), err('bad_request'));
  assert.equal(store.create('black-vault', 4).teams.length, 4);
});

test('a team can be claimed by one device only, and re-attached by token', () => {
  const { store } = setup();
  const room = store.create('black-vault', 2);
  const team = store.claimTeam(room, 't1');
  assert.throws(() => store.claimTeam(room, 't1'), err('team_taken'));
  assert.equal(store.teamByToken(room, team.deviceToken!).id, 't1');
  assert.throws(() => store.teamByToken(room, 'forged'), err('not_authorized'));
  store.releaseTeam(room, 't1');
  assert.throws(() => store.teamByToken(room, team.deviceToken ?? 'old'), err('not_authorized'));
});

test('public snapshot never contains tokens', () => {
  const { store } = setup();
  const room = store.create('black-vault', 2);
  store.claimTeam(room, 't1');
  const json = JSON.stringify(store.toPublic(room));
  assert.ok(!json.includes(room.hostToken));
  assert.ok(!json.includes(room.teams[0]!.deviceToken!));
});

test('start needs two claimed teams; pause freezes the clock', () => {
  const { store, clock } = setup();
  const room = store.create('black-vault', 3);
  store.claimTeam(room, 't1');
  assert.throws(() => store.start(room), err('not_enough_teams'));
  store.claimTeam(room, 't2');
  store.start(room);
  clock.tick(10_000);
  store.pause(room);
  clock.tick(60_000);
  assert.equal(store.elapsed(room), 10_000);
  store.resume(room);
  clock.tick(5_000);
  assert.equal(store.elapsed(room), 15_000);
});

test('first team through the last chapter wins; room ends when all claimed teams finish', () => {
  const { store, clock } = setup();
  const room = store.create('black-vault', 3);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  for (let i = 0; i < 7; i++) store.advance(room, 't2');
  assert.equal(room.winnerTeamId, 't2');
  assert.equal(room.status, 'running');
  clock.tick(1000);
  for (let i = 0; i < 7; i++) store.advance(room, 't1');
  assert.equal(room.winnerTeamId, 't2');
  assert.equal(room.status, 'finished');
});
