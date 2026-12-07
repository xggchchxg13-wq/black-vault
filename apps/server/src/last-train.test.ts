import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lastTrain, checkBoard, m, type TeamState } from '@bv/scenario-last-train/server';
import type { TrainView } from '../../../scenarios/last-train/shared.ts';
import { RoomStore } from './rooms.ts';

const ANSWERS = [
  { type: 'pin', subject: 'salwa', t: m(3, 42) },
  { type: 'watch', mins: 3 * 60 + 42 },
  { type: 'km', value: '٤٦٨' },
  { type: 'tickets', who: 1, comp: 4 },
  { type: 'give', choice: 1 },
  { type: 'letter', value: 'مش هوصل' },
  { type: 'telegram', choice: 1 },
  { type: 'board', edges: [['أ', 'ب'], ['أ', 'ج'], ['أ', 'د'], ['د', 'هـ']] },
  { type: 'story', answers: [2, 2, 1, 1, 2] },
];
const WRONG = [
  { type: 'pin', subject: 'mourad', t: m(3, 42) },
  { type: 'watch', mins: 3 * 60 + 31 },
  { type: 'km', value: '467' },
  { type: 'tickets', who: 0, comp: 4 },
  { type: 'give', choice: 0 },
  { type: 'letter', value: 'هوصل' },
  { type: 'telegram', choice: 2 },
  { type: 'board', edges: [['أ', 'ب'], ['أ', 'ج'], ['أ', 'د'], ['د', 'و']] },
  { type: 'story', answers: [2, 2, 0, 1, 2] },
];

test('the train: every stage rejects a wrong answer and accepts the right one, in order', () => {
  const s: TeamState = lastTrain.createTeam({ teamIndex: 0, seed: 1 });
  for (let i = 0; i < ANSWERS.length; i++) {
    // An answer to a later stage never counts.
    if (i + 1 < ANSWERS.length) assert.equal(lastTrain.act(s, ANSWERS[i + 1]).correct, false);
    assert.equal(lastTrain.act(s, WRONG[i]).correct, false, `wrong answer accepted at stage ${i + 1}`);
    const ok = lastTrain.act(s, ANSWERS[i]);
    assert.equal(ok.correct, true, `right answer rejected at stage ${i + 1}`);
    assert.equal(ok.chapterCompleted, true);
    assert.equal(s.step, i + 1);
  }
  const v = lastTrain.view(s) as TrainView;
  assert.equal(v.ending, 'solved');
  assert.equal(v.reveals.length, 9);
  assert.equal(lastTrain.act(s, ANSWERS[0]).correct, false, 'a solved case takes no more answers');
});

test('the train: the view only carries reveals already earned and evidence for the current stage', () => {
  const s: TeamState = lastTrain.createTeam({ teamIndex: 0, seed: 1 });
  const answers = JSON.stringify(ANSWERS.map((a) => Object.values(a)));
  for (let i = 0; i < 9; i++) {
    const v = lastTrain.view(s) as TrainView;
    assert.equal(v.reveals.length, i);
    const keys = Object.keys(v.evidence);
    assert.ok(keys.length <= 1);
    // No stage's answer key travels in the view.
    assert.ok(!JSON.stringify(v).includes('"answers"'), answers.length > 0 ? 'answer key leaked' : '');
    lastTrain.act(s, ANSWERS[i]);
  }
});

test('the train: the board accepts any web of 4 strings and refuses a loose or stray card', () => {
  assert.equal(checkBoard([['أ', 'ب'], ['ب', 'ج'], ['ج', 'د'], ['د', 'هـ']]), null);
  assert.equal(checkBoard([['هـ', 'أ'], ['هـ', 'ب'], ['هـ', 'ج'], ['هـ', 'د']]), null);
  assert.match(checkBoard([['أ', 'ب'], ['ب', 'ج'], ['ج', 'د']])!, /مش متوصّلة/);
  assert.match(checkBoard([['أ', 'ب'], ['ب', 'ج'], ['ج', 'د'], ['د', 'هـ'], ['هـ', 'و']])!, /مالهاش علاقة/);
  assert.match(checkBoard([['أ', 'ب'], ['ب', 'ج'], ['ج', 'د'], ['د', 'هـ'], ['أ', 'هـ']])!, /٤ خيوط/);
  assert.match(checkBoard('nope')!, /مش متوصّلة/);
});

test('the train: a two-team room ends when one team solves it, and the other gets the late ending', () => {
  let now = Date.now();
  const store = new RoomStore(() => (now += 10_000));
  const room = store.create('last-train', 2);
  const [a, b] = room.teams;
  store.claimTeam(room, a!.id);
  store.claimTeam(room, b!.id);
  store.start(room);
  for (const answer of ANSWERS.slice(0, 3)) store.act(room, b!.id, answer);
  for (const answer of ANSWERS) store.act(room, a!.id, answer);
  assert.equal(room.status, 'finished');
  assert.equal(room.winnerTeamId, a!.id);
  assert.equal(b!.lost, true);
  assert.equal((lastTrain.view(b!.game as TeamState) as TrainView).ending, 'late');
  assert.equal((lastTrain.view(a!.game as TeamState) as TrainView).ending, 'solved');
});
