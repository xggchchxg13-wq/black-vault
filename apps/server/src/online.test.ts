import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { TeamState } from '@bv/scenario-black-vault/server';
import { handleOnline, memoryDb, SEEN_MS, type Auth } from './online.ts';

test('a game runs over stateless requests, and each device sees only its own slice', async () => {
  const db = memoryDb();
  let now = 1_000_000;
  const call = (event: string, payload?: Record<string, unknown>, auth?: Auth) => handleOnline(db, { event, payload, auth }, () => now);

  const made = await call('room:create', { scenarioId: 'black-vault', teamCount: 2 });
  const code = made.ack.code as string;
  const host: Auth = { code, role: 'host', token: made.ack.hostToken as string };
  const teams: Auth[] = [];
  // Both devices join at the same moment: neither claim may be lost.
  const claims = await Promise.all(['t1', 't2'].map((teamId) => call('team:claim', { code, teamId })));
  for (const c of claims) teams.push({ code, role: 'team', token: c.ack.deviceToken as string });

  assert.equal((await call('host:start', undefined, teams[0])).ack.error, 'not_authorized');
  assert.equal((await call('host:start', undefined, host)).ack.ok, true);

  const state = (await db.load(code))!.state as { teams: { game: TeamState }[] };
  const word = state.teams[0]!.game.keyWord;
  const done = await call('team:action', { action: { type: 'cipher', word } }, teams[0]);
  assert.equal((done.ack.outcome as { correct: boolean }).correct, true);
  assert.ok(done.snapshot!.priv && !done.snapshot!.monitor);

  const screen = await call('sync', undefined, { code, role: 'screen' });
  assert.ok(!screen.snapshot!.priv && !screen.snapshot!.monitor);
  assert.doesNotMatch(JSON.stringify(screen), new RegExp(`${word}|hostToken|deviceToken`));
  assert.equal((await call('sync', undefined, { code, role: 'host', token: 'guess' })).ack.ok, false);

  now += SEEN_MS + 1;
  const later = await call('sync', undefined, teams[0]);
  assert.deepEqual(later.snapshot!.room.teams.map((t) => t.connected), [true, false]);

  await call('host:release-team', { teamId: 't1' }, host);
  assert.equal((await call('sync', undefined, teams[0])).ack.error, 'not_authorized');
});

test('host controls reach the other devices', async () => {
  const db = memoryDb();
  const call = (event: string, payload?: Record<string, unknown>, auth?: Auth) => handleOnline(db, { event, payload, auth });
  const made = await call('room:create', { scenarioId: 'black-vault', teamCount: 2 });
  const code = made.ack.code as string;
  const host: Auth = { code, role: 'host', token: made.ack.hostToken as string };
  const claim = await call('team:claim', { code, teamId: 't1' });
  const team: Auth = { code, role: 'team', token: claim.ack.deviceToken as string };
  await call('team:claim', { code, teamId: 't2' });
  await call('host:start', undefined, host);
  for (const [event, payload] of [['host:hint', { teamId: 't1', text: 'hint' }], ['host:pause'], ['host:resume'], ['host:end']] as const) {
    const reply = await call(event, payload, host);
    assert.equal(reply.ack.ok, true, `${event}: ${JSON.stringify(reply.ack)}`);
    const seen = await call('sync', undefined, team);
    assert.equal(seen.snapshot!.room.status, reply.snapshot!.room.status, event);
    assert.equal(seen.snapshot!.version, reply.snapshot!.version, event);
  }
});
