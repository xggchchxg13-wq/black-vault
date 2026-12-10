import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answersOf, CHAPTERS, MAX_MISDISPATCH, MONASTERY, outOfRange, SOUND, TA_KM, type TeamState } from '@bv/scenario-out-of-range/server';
import type { RangeAction, RangeView } from '../../../scenarios/out-of-range/shared.ts';
import { RoomStore } from './rooms.ts';

function answers(s: TeamState): RangeAction[] {
  const a = answersOf(s);
  return [
    { type: 'ransom', post: a.ransom },
    { type: 'tower', cell: a.tower },
    { type: 'bell', metres: a.bell },
    { type: 'sms', ...a.sms },
    { type: 'sky', star: a.sky },
    { type: 'dispatch', zone: a.dispatch },
  ];
}
const team = (seed: number, teamIndex = seed % 6) => outOfRange.createTeam({ teamIndex, seed: seed * 104729 });
const d = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('every chapter can be solved in order, and only in order', () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = team(seed);
    const all = answers(s);
    for (let i = 0; i < CHAPTERS; i++) {
      if (i + 1 < CHAPTERS) assert.equal(outOfRange.act(s, all[i + 1]).correct, false, 'no skipping ahead');
      const out = outOfRange.act(s, all[i]);
      assert.equal(out.correct, true, `seed ${seed} chapter ${i + 1}: ${out.note}`);
    }
    assert.equal((outOfRange.view(s) as RangeView).ending, 'rescued');
  }
});

test('the evidence makes each answer derivable, and only that answer', () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = team(seed);
    // 1 · exactly one archive post matches the ransom photo in all four visible things.
    const same = s.ransom.archive.filter((p) => JSON.stringify(p.scene) === JSON.stringify(s.ransom.scene));
    assert.equal(same.length, 1);
    assert.equal(same[0]!.id, s.ransom.answer);
    for (const p of s.ransom.archive) {
      if (p.id === s.ransom.answer) continue;
      const diffs = (['ridge', 'scarf', 'hand', 'cairn'] as const).filter((k) => p.scene[k] !== s.ransom.scene[k]).length;
      assert.equal(diffs, 1, 'every decoy differs in exactly one thing');
    }
    // 2 · the phone sits in the answer square, inside every tower's band.
    const P = s.towers.P;
    for (const t of s.towers.towers) assert.ok(Math.abs(d(P, [t.x, t.y]) - t.ta * TA_KM) <= TA_KM / 2);
    // 3 · bell timing gives the same distance as the map.
    const bell = s.bell.wave.events.find((e) => e.kind === 'bell')!.at;
    const measured = (bell + s.bell.wave.startOffset) * SOUND;
    assert.ok(Math.abs(measured - d(P, MONASTERY) * 1000) < 40, `bell ${measured} vs map ${d(P, MONASTERY) * 1000}`);
    const echo = s.bell.wave.events.find((e) => e.kind === 'echo')!.at;
    assert.ok(echo - bell >= 1.19, 'the echo is clearly later than the bell');
    // 4 · the check digit holds for the answer.
    const { e, n } = s.sms.answer;
    assert.equal((s.sms.cell.e + e + s.sms.cell.n + n) % 10, s.sms.cell.chk);
    // 5 · Polaris lies five pointer-lengths from Dubhe along the pointer line.
    const [merak, dubhe] = [s.sky.sky.plough[5]!, s.sky.sky.plough[6]!];
    const pol = s.sky.sky.stars.find((x) => x.id === s.sky.answer)!;
    const exp: [number, number] = [dubhe[0] + 5 * (dubhe[0] - merak[0]), dubhe[1] + 5 * (dubhe[1] - merak[1])];
    assert.ok(d([pol.x, pol.y], exp) < 3);
    for (const other of s.sky.sky.stars.filter((x) => x.pick && x.id !== pol.id)) assert.ok(d([other.x, other.y], exp) > 28, 'no decoy sits on the 5× point');
    // 6 · four zones, one per rule broken, the answer breaks none.
    assert.equal(new Set(s.landing.landing.zones.map((z) => z.id)).size, 4);
    const good = s.landing.landing.zones.find((z) => z.id === s.landing.answer)!;
    assert.ok(good.y > 0 && Math.hypot(good.x, good.y) <= 600);
    const far = s.landing.landing.zones.find((z) => z.id === s.landing.traps.far)!;
    assert.ok(Math.hypot(far.x, far.y) > 800);
    assert.ok(s.landing.landing.zones.find((z) => z.id === s.landing.traps.south)!.y < 0);
  }
});

test('teams in one room get different answers', () => {
  const room = Array.from({ length: 6 }, (_, i) => outOfRange.createTeam({ teamIndex: i, seed: 424242 }));
  for (const key of ['ransom', 'tower', 'bell', 'sky'] as const) {
    const vals = room.map((s) => JSON.stringify(answersOf(s)[key]));
    assert.ok(new Set(vals).size >= 4, `${key} varies between teams`);
  }
});

test('the view never carries an answer', () => {
  const s = team(7);
  const a = answersOf(s);
  for (let i = 0; i < CHAPTERS; i++) {
    const json = JSON.stringify(outOfRange.view(s));
    assert.ok(!json.includes('"answer'), 'no answer field');
    assert.ok(!json.includes('"P"'), 'no phone position');
    assert.ok(!json.includes('traps'));
    if (i === 1) assert.ok(!json.includes(`"${a.tower}"`), 'the square is not in the view');
    outOfRange.act(s, answers(s)[i]);
  }
});

test('three wrong dispatches end the run; the right one after a wrong one carries a time penalty', () => {
  const s = team(11);
  const all = answers(s);
  for (let i = 0; i < 5; i++) outOfRange.act(s, all[i]);
  const t = answersOf(s).traps;
  let out = outOfRange.act(s, { type: 'dispatch', zone: t.slope });
  assert.equal(out.correct, false);
  assert.ok(out.note!.includes('مايل'));
  assert.equal(out.lock?.device, 'radio');
  out = outOfRange.act(s, all[5]);
  assert.equal(out.correct, true);
  assert.equal(out.penaltyMs, 3 * 60_000);

  const s2 = team(12);
  for (let i = 0; i < 5; i++) outOfRange.act(s2, answers(s2)[i]);
  const t2 = answersOf(s2).traps;
  const wrong = [t2.slope, t2.far, t2.south];
  for (let k = 0; k < MAX_MISDISPATCH; k++) out = outOfRange.act(s2, { type: 'dispatch', zone: wrong[k] });
  assert.equal(out.lost, true);
  assert.equal((outOfRange.view(s2) as RangeView).ending, 'lost');
  assert.equal(outOfRange.act(s2, answers(s2)[5]).correct, false, 'a lost team cannot finish');
});

test('the echo trap and the check-digit trap get their own notes', () => {
  const s = team(21);
  const all = answers(s);
  outOfRange.act(s, all[0]);
  outOfRange.act(s, all[1]);
  const echo = s.bell.wave.events.find((e) => e.kind === 'echo')!.at;
  const out = outOfRange.act(s, { type: 'bell', metres: Math.round((echo + s.bell.wave.startOffset) * SOUND) });
  assert.ok(out.note!.includes('الصدى'));
  outOfRange.act(s, all[2]);
  const { e } = answersOf(s).sms;
  const e2 = (e + 1) % 10;
  const n2 = (((s.sms.cell.chk - s.sms.cell.e - s.sms.cell.n - e2) % 10) + 10) % 10;
  const miss = outOfRange.act(s, { type: 'sms', e: e2, n: n2 });
  assert.ok(miss.note!.includes('الوادي'));
});

test('junk is refused without throwing', () => {
  const s = team(3);
  for (const junk of [null, 1, 'x', {}, { type: 'toString' }, { type: '__proto__' }, { type: 'tower', cell: { a: 1 } }, { type: 'ransom', post: ['x'] }]) {
    assert.equal(outOfRange.act(s, junk).correct, false);
  }
  assert.equal(s.step, 0);
});

test('when another team is first, the rest get the late ending', () => {
  const store = new RoomStore();
  const room = store.create('out-of-range', 2);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  const [a, b] = room.teams;
  for (const act of answers(a!.game as TeamState)) store.act(room, 't1', act);
  assert.equal(room.winnerTeamId, 't1');
  assert.equal((outOfRange.view(b!.game as TeamState) as RangeView).ending, 'late');
});

test('state survives a JSON snapshot between every chapter (server restart, online mode)', () => {
  for (let seed = 1; seed < 25; seed++) {
    let s = JSON.parse(JSON.stringify(outOfRange.createTeam({ teamIndex: seed % 6, seed: seed * 31337 }))) as TeamState;
    for (let i = 0; i < CHAPTERS; i++) {
      s = JSON.parse(JSON.stringify(s)) as TeamState;
      JSON.stringify(outOfRange.view(s));
      const out = outOfRange.act(s, answers(s)[i]!);
      assert.equal(out.correct, true, `seed ${seed} chapter ${i + 1}: ${out.note}`);
    }
  }
});
