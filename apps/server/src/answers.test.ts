import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleOnline, memoryDb, type Auth } from './online.ts';

test('only the host receives an answer for every step of every case', async () => {
  for (const scenarioId of ['black-vault', 'last-train', 'golden-face', 'out-of-range', 'perfumers-will']) {
    const db = memoryDb();
    const call = (event: string, payload?: Record<string, unknown>, auth?: Auth) => handleOnline(db, { event, payload, auth });
    const made = await call('room:create', { scenarioId, teamCount: 2 });
    const code = made.ack.code as string;
    const host: Auth = { code, role: 'host', token: made.ack.hostToken as string };
    const claim = await call('team:claim', { code, teamId: 't1' });
    const team: Auth = { code, role: 'team', token: claim.ack.deviceToken as string };
    await call('team:claim', { code, teamId: 't2' });
    await call('host:start', undefined, host);

    const monitor = (await call('sync', undefined, host)).snapshot!.monitor![0]!;
    assert.ok(monitor.answers.length >= 6, scenarioId);
    assert.equal(monitor.answers[0]!.stepId, monitor.stepId, scenarioId);
    for (const a of monitor.answers) assert.ok(a.label && a.text && !/undefined|NaN/.test(a.text), `${scenarioId} ${a.stepId}: ${a.text}`);

    for (const auth of [team, { code, role: 'screen' } as Auth]) {
      assert.doesNotMatch(JSON.stringify(await call('sync', undefined, auth)), /"answers"/, scenarioId);
    }
  }
});
