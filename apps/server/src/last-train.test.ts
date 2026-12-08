import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lastTrain, m, STAGES, type TeamState } from '@bv/scenario-last-train/server';
import type { TrainView } from '../../../scenarios/last-train/shared.ts';
import { RoomStore } from './rooms.ts';

const PINS = [
  { type: 'pin', subject: 'salwa', t: m(1, 5) },
  { type: 'pin', subject: 'fawkia', t: m(2, 40) },
  { type: 'pin', subject: 'sabry', t: m(3, 42) },
];
/** One winning action per stage; stage 3 (index 2) takes the three pins in turn. */
const ANSWERS: unknown[][] = [
  [{ type: 'pills', value: '١٨' }],
  [{ type: 'key', value: '7' }],
  PINS,
  [{ type: 'watch', mins: 3 * 60 + 31 }],
  [{ type: 'med', ids: ['shoe', 'scar', 'hand'] }],
  [{ type: 'tattoo', value: '٣٢٤' }],
  [{ type: 'record', value: '55182' }],
  [{ type: 'km', value: '٤٦٨' }],
  [{ type: 'morse', value: 'km468 0345 first ferry' }],
  [{ type: 'ferry', port: 'safaga', time: '7:30' }],
  [{ type: 'crossword', value: 'كتاب ليلي' }],
  [{ type: 'call', name: 'رشدي عزمي', port: 'safaga', time: '07:30' }],
];
const WRONG = [
  { type: 'pills', value: '28' },
  { type: 'key', value: '3' },
  { type: 'pin', subject: 'laila', t: m(3, 42) },
  { type: 'watch', mins: 3 * 60 + 20 },
  { type: 'med', ids: ['scar', 'shoe', 'ring'] },
  { type: 'tattoo', value: '423' },
  { type: 'record', value: '54371' },
  { type: 'km', value: '467' },
  { type: 'morse', value: 'km468 0345 first ferr' },
  { type: 'ferry', port: 'hurghada', time: '7:45' },
  { type: 'ferry', port: 'marsa', time: '9:30' },
  { type: 'crossword', value: 'شنطة ليلى' },
  { type: 'call', name: 'فؤاد الشريف', port: 'safaga', time: '7:30' },
];

test('the train: every stage rejects a wrong answer and accepts the right one, in order', () => {
  assert.equal(ANSWERS.length, STAGES);
  const s: TeamState = lastTrain.createTeam({ teamIndex: 0, seed: 1 });
  for (let i = 0; i < STAGES; i++) {
    // An answer to a later stage never counts.
    if (i + 1 < STAGES) assert.equal(lastTrain.act(s, ANSWERS[i + 1]![0]).correct, false);
    assert.equal(lastTrain.act(s, WRONG[i]).correct, false, `wrong answer accepted at stage ${i + 1}`);
    const steps = ANSWERS[i]!;
    steps.forEach((a, k) => {
      const ok = lastTrain.act(s, a);
      assert.equal(ok.correct, true, `right answer rejected at stage ${i + 1}`);
      assert.equal(!!ok.chapterCompleted, k === steps.length - 1);
    });
    assert.equal(s.step, i + 1);
  }
  const v = lastTrain.view(s) as TrainView;
  assert.equal(v.ending, 'solved');
  assert.equal(v.reveals.length, STAGES);
  assert.equal(lastTrain.act(s, ANSWERS[0]![0]).correct, false, 'a solved case takes no more answers');
});

test('the train: pins count once each and only inside their minute window', () => {
  const s: TeamState = { step: 2, pins: [], ending: null };
  assert.equal(lastTrain.act(s, { type: 'pin', subject: 'salwa', t: m(1, 20) }).correct, false);
  assert.equal(lastTrain.act(s, PINS[0]).correct, true);
  const again = lastTrain.act(s, PINS[0]);
  assert.equal(again.chapterCompleted, undefined);
  assert.deepEqual((lastTrain.view(s) as TrainView).evidence.pinned, ['salwa']);
  assert.equal(s.step, 2);
});

test('the call refuses the killer\'s own name with a hint', () => {
  const s: TeamState = { step: 11, pins: [], ending: null };
  const r = lastTrain.act(s, { type: 'call', name: 'فواد', port: 'safaga', time: '7:30' });
  assert.equal(r.correct, false);
  assert.match(r.note!, /مش مسافر باسمه/);
});

test('the train: the view only carries reveals already earned, never the answer key', () => {
  const s: TeamState = lastTrain.createTeam({ teamIndex: 0, seed: 1 });
  for (let i = 0; i < STAGES; i++) {
    const v = lastTrain.view(s) as TrainView;
    assert.equal(v.reveals.length, i);
    assert.ok(Object.keys(v.evidence).length <= 1);
    const json = JSON.stringify(v);
    const secret = ({ 8: 'KM468', 9: '7:22', 10: 'كتاب ليلى' } as Record<number, string>)[i];
    if (secret) assert.ok(!json.includes(secret), `stage ${i + 1} leaks ${secret}`);
    for (const a of ANSWERS[i]!) lastTrain.act(s, a);
  }
});

test('the train: a room saved before the v2 story does not crash on the pin stage', () => {
  const s = { step: 2, pinned: null, ending: null } as unknown as TeamState;
  assert.equal(lastTrain.act(s, PINS[0]).correct, true);
  assert.ok(Array.isArray((lastTrain.view(s) as TrainView).evidence.pinned));
});

test('the train: a two-team room ends when one team solves it, and the other gets the late ending', () => {
  let now = Date.now();
  const store = new RoomStore(() => (now += 10_000));
  const room = store.create('last-train', 2);
  const [a, b] = room.teams;
  store.claimTeam(room, a!.id);
  store.claimTeam(room, b!.id);
  store.start(room);
  for (const answer of ANSWERS.slice(0, 3).flat()) store.act(room, b!.id, answer);
  for (const answer of ANSWERS.flat()) store.act(room, a!.id, answer);
  assert.equal(room.status, 'finished');
  assert.equal(room.winnerTeamId, a!.id);
  assert.equal(b!.lost, true);
  assert.equal((lastTrain.view(b!.game as TeamState) as TrainView).ending, 'late');
  assert.equal((lastTrain.view(a!.game as TeamState) as TrainView).ending, 'solved');
});
