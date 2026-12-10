import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answersOf, CHAPTERS, COLS, ESSENCES, perfumersWill, STATIONS, type TeamState } from '@bv/scenario-perfumers-will/server';
import type { WillAction, WillView } from '../../../scenarios/perfumers-will/shared.ts';
import { RoomStore } from './rooms.ts';

function answers(s: TeamState): WillAction[] {
  const a = answersOf(s);
  return [
    { type: 'bottle', essence: a.bottle },
    { type: 'formula', drops: a.formula },
    { type: 'ticket', ...a.ticket },
    { type: 'musicbox', number: a.musicbox },
    { type: 'claim', no: a.claim },
    { type: 'label', letters: a.label, heir: 'maryam' },
  ];
}
const team = (seed: number, teamIndex = seed % 6) => perfumersWill.createTeam({ teamIndex, seed: seed * 7907 });
const view = (s: TeamState) => perfumersWill.view(s) as WillView;

test('every chapter can be solved in order, and only in order', () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = team(seed);
    const all = answers(s);
    for (let i = 0; i < CHAPTERS; i++) {
      if (i + 1 < CHAPTERS) assert.equal(perfumersWill.act(s, all[i + 1]).correct, false, 'no skipping ahead');
      const out = perfumersWill.act(s, all[i]);
      assert.equal(out.correct, true, `seed ${seed} chapter ${i + 1}: ${out.note}`);
    }
    assert.equal(view(s).ending, 'heir');
  }
});

test('the evidence makes each answer derivable, and only that answer', () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = team(seed);
    const a = answersOf(s);
    // 1 · decoding the Greek note with the chart names the answer bottle after "in the".
    const dec = new Map(view(s).evidence.note!.chart.map(([g, ar]) => [g, ar]));
    const text = [...view(s).evidence.note!.greek].map((c) => dec.get(c) ?? c).join('');
    const enc = (w: string) => [...w].join('');
    assert.ok(text.endsWith(`في ال${enc(a.bottle)}.`), text);
    assert.ok(text.includes(`مش في ال${a.decoy}`));
    assert.equal(new Set(view(s).evidence.note!.chart.map(([g]) => g)).size, 24, 'one Greek letter per Arabic letter');
    perfumersWill.act(s, answers(s)[0]);
    // 2 · winter parts scaled to the flacon.
    const f = view(s).evidence.formula!;
    const winter = [f.summer[0]!, f.summer[1]! * 2, f.summer[2]! / 2, f.summer[3]!];
    const k = f.drops / winter.reduce((x, y) => x + y, 0);
    assert.ok(Number.isInteger(k) && k >= 2);
    assert.deepEqual(winter.map((x) => x * k), a.formula);
    perfumersWill.act(s, answers(s)[1]);
    // 3 · exactly one day-month repeats, and every ticket on it goes to one station.
    const tickets = view(s).evidence.tickets!.tickets;
    const count = new Map<string, number>();
    for (const t of tickets) count.set(`${t.day}-${t.month}`, (count.get(`${t.day}-${t.month}`) ?? 0) + 1);
    const repeated = [...count].filter(([, n]) => n > 1);
    assert.equal(repeated.length, 1);
    assert.equal(repeated[0]![0], `${a.ticket.day}-${a.ticket.month}`);
    const ritual = tickets.filter((t) => t.day === a.ticket.day && t.month === a.ticket.month);
    assert.equal(new Set(ritual.map((t) => t.station)).size, 1);
    assert.equal(new Set(ritual.map((t) => t.year)).size, ritual.length, 'different years');
    assert.equal(ritual[0]!.station, a.ticket.station);
    perfumersWill.act(s, answers(s)[2]);
    // 4 · reading sounding pins from the notch gives the number.
    const mb = view(s).evidence.musicbox!;
    const read = [...mb.pins.filter((p) => !p.bent)].sort((x, y) => ((x.col - mb.notch + COLS) % COLS) - ((y.col - mb.notch + COLS) % COLS)).slice(0, 4).map((p) => p.tooth).join('');
    assert.equal(read, a.musicbox);
    assert.ok(!a.rotations.includes(a.musicbox));
    perfumersWill.act(s, answers(s)[3]);
    // 5 · only the right claim carries the right name, date, station and number.
    const claims = view(s).evidence.claims!.claims;
    const right = claims.filter((c) => c.ink.includes('يحيى') && c.ink.includes(a.musicbox.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]!)) && c.ink.includes(STATIONS[a.ticket.station]!));
    assert.equal(right.length, 1);
    assert.equal(right[0]!.no, a.claim);
    perfumersWill.act(s, answers(s)[4]);
    // 6 · the chart spells the true name.
    const chart = new Map(view(s).evidence.label!.chart.map(([g, ar]) => [ar, g]));
    assert.deepEqual(['ي', 'ح', 'ي', 'ي'].map((x) => chart.get(x)), a.label);
  }
});

test('teams in one room get different answers', () => {
  const room = Array.from({ length: 6 }, (_, i) => perfumersWill.createTeam({ teamIndex: i, seed: 31337 }));
  for (const key of ['bottle', 'formula', 'ticket', 'musicbox', 'claim', 'label'] as const) {
    const vals = room.map((s) => JSON.stringify(answersOf(s)[key]));
    assert.ok(new Set(vals).size >= 4, `${key} varies between teams`);
  }
});

test('the view never carries an answer, and evidence opens one chapter at a time', () => {
  const s = team(5);
  for (let i = 0; i < CHAPTERS; i++) {
    const v = view(s);
    const json = JSON.stringify(v);
    assert.ok(!json.includes('"answer'), 'no answer field');
    assert.ok(!json.includes('noOf') && !json.includes('rotations') && !json.includes('homeStation'));
    assert.equal(Object.keys(v.evidence).length, 1, 'only this chapter is open');
    if (i < 4) assert.ok(!json.includes('يحيى'), 'the true name stays hidden until the claims');
    perfumersWill.act(s, answers(s)[i]);
  }
});

test('traps get their own notes and locks escalate', () => {
  const s = team(9);
  const a = answersOf(s);
  let out = perfumersWill.act(s, { type: 'bottle', essence: a.decoy });
  assert.ok(out.note!.includes('لآخرها'));
  assert.equal(out.lock, undefined, 'first miss is free');
  out = perfumersWill.act(s, { type: 'bottle', essence: ESSENCES.find((e) => e !== a.bottle && e !== a.decoy) });
  assert.equal(out.lock?.device, 'notebook');
  assert.equal(out.lock?.ms, 30_000);
  perfumersWill.act(s, answers(s)[0]);

  const f = view(s).evidence.formula!;
  const sum = f.summer.reduce((x, y) => x + y, 0);
  if (f.drops % sum === 0) {
    out = perfumersWill.act(s, { type: 'formula', drops: f.summer.map((x) => (x * f.drops) / sum) });
    assert.ok(out.note!.includes('الصيف'));
  }
  perfumersWill.act(s, answers(s)[1]);
  out = perfumersWill.act(s, { type: 'ticket', station: a.homeStation, day: a.ticket.day, month: a.ticket.month });
  assert.ok(out.note!.includes('يوم مختلف'));
  perfumersWill.act(s, answers(s)[2]);
  out = perfumersWill.act(s, { type: 'musicbox', number: a.rotations[0] });
  assert.ok(out.note!.includes('العلامة'));
  perfumersWill.act(s, answers(s)[3]);
  out = perfumersWill.act(s, { type: 'claim', no: a.claimOf.mahmoud });
  assert.ok(out.note!.includes('صندوق الموسيقى'));
  perfumersWill.act(s, answers(s)[4]);
  out = perfumersWill.act(s, { type: 'label', letters: a.label, heir: 'mahmoud' });
  assert.ok(out.note!.includes('الحكاية'));
});

test('junk is refused without throwing', () => {
  const s = team(3);
  for (const junk of [null, 1, 'x', {}, { type: 'toString' }, { type: '__proto__' }, { type: 'bottle', essence: { a: 1 } }, { type: 'formula', drops: 'x' }]) {
    assert.equal(perfumersWill.act(s, junk).correct, false);
  }
  assert.equal(s.step, 0);
});

test('when another team is first, the rest get the late ending', () => {
  const store = new RoomStore();
  const room = store.create('perfumers-will', 2);
  store.claimTeam(room, 't1');
  store.claimTeam(room, 't2');
  store.start(room);
  const [a, b] = room.teams;
  for (const act of answers(a!.game as TeamState)) store.act(room, 't1', act);
  assert.equal(room.winnerTeamId, 't1');
  assert.equal(view(b!.game as TeamState).ending, 'late');
});

test('state survives a JSON snapshot between every chapter (server restart, online mode)', () => {
  for (let seed = 1; seed < 25; seed++) {
    let s = JSON.parse(JSON.stringify(perfumersWill.createTeam({ teamIndex: seed % 6, seed: seed * 31337 }))) as TeamState;
    for (let i = 0; i < CHAPTERS; i++) {
      s = JSON.parse(JSON.stringify(s)) as TeamState;
      JSON.stringify(perfumersWill.view(s));
      const out = perfumersWill.act(s, answers(s)[i]!);
      assert.equal(out.correct, true, `seed ${seed} chapter ${i + 1}: ${out.note}`);
    }
  }
});
