import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, goldenFace, shadowMetres, type TeamState } from '@bv/scenario-golden-face/server';
import type { GoldenAction, GoldenView } from '../../../scenarios/golden-face/shared.ts';
import { RoomStore } from './rooms.ts';

/** The correct action for each chapter, read from the team's secret state (what the answer key says). */
function answers(s: TeamState): GoldenAction[] {
  return [
    { type: 'telegram', ids: s.telegram.answer },
    { type: 'mirror', regions: s.mask.answer },
    { type: 'crate', no: s.crates.answer },
    { type: 'tracks', ...s.tracks.answer },
    { type: 'receipt', ...s.receipt.answer },
    { type: 'shadow', time: s.shadow.answer },
    { type: 'report', culprit: 'marcel', crate: s.crates.answer, time: s.shadow.answer, hid: 'reis' },
  ];
}

test('a team can solve every chapter in order, and only in order', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = goldenFace.createTeam({ teamIndex: seed % 6, seed: seed * 7919 });
    const all = answers(s);
    for (let i = 0; i < CHAPTERS; i++) {
      if (i + 1 < CHAPTERS) assert.equal(goldenFace.act(s, all[i + 1]).correct, false, 'a later chapter cannot be answered early');
      const out = goldenFace.act(s, all[i]);
      assert.equal(out.correct, true, `seed ${seed} chapter ${i + 1}`);
      assert.equal(out.chapterCompleted, true);
    }
    const v = goldenFace.view(s) as GoldenView;
    assert.equal(v.ending, 'solved');
    assert.equal(v.reveals.length, CHAPTERS);
    assert.equal(goldenFace.act(s, all[0]).correct, false, 'a closed case takes no answers');
  }
});

test('the evidence makes each answer derivable', () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = goldenFace.createTeam({ teamIndex: seed % 5, seed: seed * 104_729 });
    // Telegram: reversing each word finds the true entry; the naive spelling of words 1, 2 and 5 hits a trap entry.
    const book = new Map(s.telegram.book.map((e) => [e.code, e.id]));
    const decoded = s.telegram.words.map((w) => book.get([...w].reverse().join('')));
    assert.deepEqual(decoded, s.telegram.answer);
    assert.equal(s.telegram.words.filter((w) => book.has(w)).length, 3);
    // Light table: the replica is the mirror of the plate, three marks, distinct regions.
    assert.equal(new Set(s.mask.answer).size, 3);
    // Crates: exactly one crate is heavier than the manifest by more than a margin note explains.
    const heavy = s.crates.crates.filter((c) => c.weighed - c.declared > 0.15 && !c.note);
    assert.deepEqual(heavy.map((c) => c.no), [s.crates.answer]);
    // Tracks: each boot length converts to the inches Evelyn wrote, and the hobnail pair differ by at least 2.5 cm.
    const hob = s.tracks.boots.filter((b) => b.sole === 'hob');
    assert.equal(hob.length, 2);
    assert.ok(Math.abs(hob[0]!.cm - hob[1]!.cm) >= 2.5);
    // Shadow: the tip's length is closer to the answer's table row than to any other row.
    const len = Math.hypot(...s.shadow.tip);
    const nearest = [...s.shadow.table].sort((a, b) => Math.abs(a.metres - len) - Math.abs(b.metres - len))[0]!;
    assert.equal(nearest.time, s.shadow.answer, `seed ${seed}: tip ${s.shadow.tip} = ${len.toFixed(2)}`);
    // Receipt: one errand on the answer date mentions the goldbeater for Marcel.
    const key = `${s.receipt.answer.month}-${String(s.receipt.answer.day).padStart(2, '0')}`;
    assert.ok(s.receipt.errands.some((e: { day: string; text: string }) => e.day === key && e.text.includes('مارسيل')));
  }
});

test('the shadow table matches the sun', () => {
  assert.ok(shadowMetres(15 * 60) > 3.9 && shadowMetres(15 * 60) < 4.5);
  assert.ok(shadowMetres(16 * 60) > shadowMetres(15 * 60 + 45));
});

test('teams in one room get different answers', () => {
  const seed = 424242;
  const teams = Array.from({ length: 6 }, (_, teamIndex) => goldenFace.createTeam({ teamIndex, seed }));
  const distinct = (f: (s: TeamState) => unknown) => new Set(teams.map((t) => JSON.stringify(f(t)))).size;
  assert.equal(distinct((t) => t.plate), 6, 'plate numbers');
  assert.equal(distinct((t) => t.shadow.answer), 6, 'shadow times');
  assert.equal(distinct((t) => t.receipt.answer), 6, 'receipt dates');
  assert.ok(distinct((t) => t.crates.answer) >= 5, 'crate numbers');
  assert.equal(distinct((t) => t.telegram.answer), 6, 'telegram ids');
});

test('the view never carries an answer', () => {
  const s = goldenFace.createTeam({ teamIndex: 0, seed: 99 });
  for (const a of answers(s)) {
    const v = JSON.stringify(goldenFace.view(s));
    assert.ok(!v.includes('"answer"'), 'no answer field');
    if (s.step === 2) assert.ok(!v.includes('maskCrate'));
    goldenFace.act(s, a);
  }
});

test('wrong answers lock the chapter instrument after the first miss, longer each time', () => {
  const s = goldenFace.createTeam({ teamIndex: 1, seed: 5 });
  const first = goldenFace.act(s, { type: 'crate', no: 0 } as GoldenAction);
  assert.equal(first.correct, false);
  goldenFace.act(s, answers(s)[0]!);
  const m1 = goldenFace.act(s, { type: 'mirror', regions: ['band', 'lips', 'beard'] });
  assert.equal(m1.lock, undefined, 'first miss is free');
  assert.match(m1.note ?? '', /النوتش/);
  const m2 = goldenFace.act(s, { type: 'mirror', regions: ['brow-l', 'lips', 'beard'] });
  assert.equal(m2.lock?.device, 'lighttable');
  assert.equal(m2.lock?.ms, 30_000);
  const m3 = goldenFace.act(s, { type: 'mirror', regions: ['brow-r', 'lips', 'beard'] });
  assert.equal(m3.lock?.ms, 60_000);
  assert.equal(goldenFace.deviceOf?.({ type: 'mirror' }), 'lighttable');
});

test('junk actions are refused without throwing', () => {
  const s = goldenFace.createTeam({ teamIndex: 0, seed: 3 });
  for (const junk of [null, 7, 'x', { type: 'telegram' }, { type: 'telegram', ids: 'abc' }, { type: '__proto__' }, { type: 'report' }]) {
    assert.equal(goldenFace.act(s, junk).correct, false);
  }
  assert.equal(s.step, 0);
});

test('when another team closes the case, the rest get the late ending', () => {
  const store = new RoomStore();
  const room = store.create('golden-face', 2);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  const [a, b] = room.teams;
  for (const act of answers(a!.game as TeamState)) store.act(room, 't1', act);
  assert.equal(room.winnerTeamId, 't1');
  assert.equal(room.status, 'finished');
  assert.equal((goldenFace.view(b!.game as TeamState) as GoldenView).ending, 'late');
});

test('state survives a JSON snapshot between every chapter (server restart, online mode)', () => {
  for (let seed = 1; seed < 25; seed++) {
    let s = JSON.parse(JSON.stringify(goldenFace.createTeam({ teamIndex: seed % 6, seed: seed * 31337 }))) as TeamState;
    for (let i = 0; i < CHAPTERS; i++) {
      s = JSON.parse(JSON.stringify(s)) as TeamState;
      JSON.stringify(goldenFace.view(s));
      const out = goldenFace.act(s, answers(s)[i]!);
      assert.equal(out.correct, true, `seed ${seed} chapter ${i + 1}: ${out.note}`);
    }
  }
});
