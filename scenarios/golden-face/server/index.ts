// SERVER ONLY. Answers live here; the web app must never import this folder.
// Story bible: design/golden-face/story.md · answer key: design/golden-face/solution.md
import type { ActionOutcome, ScenarioServer } from '@bv/engine';
import { arDigits, between, normAnswer, perTeam, pick, rng, shuffled, type Rng } from '@bv/engine';
import type {
  Boot, CodeEntry, Crate, Errand, Evidence, GoldenView, MaskMark, MaskRegion, PersonId, Reveal, ShadowRow, Track,
} from '../shared.ts';

export const CHAPTERS = 7;

// ---------- chapter 1: the telegram ----------
const MESSAGE = ['STOP ALL SEALING', 'THE FACE IS FALSE', 'COMPARE AGAINST', 'GLASS PLATE NUMBER'];
/** Read without reversing, the first two words land on these instead: a coherent-looking lie. */
const NAIVE = ['SEAL AND SHIP TODAY', 'THE FACE IS SOUND'];
const FILLER = [
  'ALL WELL HERE', 'SEND MONEY BY POST', 'ARRIVE BY NIGHT TRAIN', 'REPORT TO CAIRO', 'INSPECTOR DELAYED',
  'COMPARE AGAINST CRATE LIST', 'FIELD DIARY PAGE', 'WAIT FOR MY LETTER', 'WEATHER FAIR', 'SHAFT CLEARED',
  'WORKMEN PAID', 'PHOTOGRAPHS FOLLOW',
];
const NUMBER_WORDS: Record<number, string> = {
  21: 'TWENTY ONE', 22: 'TWENTY TWO', 23: 'TWENTY THREE', 24: 'TWENTY FOUR', 25: 'TWENTY FIVE', 26: 'TWENTY SIX',
  27: 'TWENTY SEVEN', 28: 'TWENTY EIGHT', 29: 'TWENTY NINE', 31: 'THIRTY ONE', 32: 'THIRTY TWO', 33: 'THIRTY THREE',
  34: 'THIRTY FOUR', 35: 'THIRTY FIVE', 36: 'THIRTY SIX', 37: 'THIRTY SEVEN', 38: 'THIRTY EIGHT',
};
const PLATES = Object.keys(NUMBER_WORDS).map(Number);

function codeWords(n: number, r: Rng): string[] {
  const C = 'BDFGKLMNPRSTVZ', V = 'AEIOU';
  const out = new Set<string>();
  while (out.size < n) {
    const w = [C, V, C, V, C].map((set) => pick([...set], r)).join('');
    const back = [...w].reverse().join('');
    if (w === back || out.has(back)) continue;
    out.add(w);
  }
  return [...out];
}

function buildTelegram(plate: number, r: Rng) {
  const decoyNumbers = shuffled(PLATES.filter((p) => p !== plate), r).slice(0, 6);
  const words = codeWords(4 + 1 + FILLER.length + decoyNumbers.length + 3, r);
  let w = 0;
  const book: CodeEntry[] = [];
  const add = (code: string, meaning: string) => {
    const e = { id: `c${book.length + 1}${Math.floor(r() * 1e4).toString(36)}`, code, meaning };
    book.push(e);
    return e;
  };
  const truth = [...MESSAGE, NUMBER_WORDS[plate]!].map((m) => add(words[w++]!, m));
  const reversed = truth.map((e) => [...e.code].reverse().join(''));
  // Traps: the reversed spelling of the first two words and the number is itself a real entry.
  add(reversed[0]!, NAIVE[0]!);
  add(reversed[1]!, NAIVE[1]!);
  add(reversed[4]!, NUMBER_WORDS[decoyNumbers[0]!]!);
  for (const f of FILLER) add(words[w++]!, f);
  for (const d of decoyNumbers.slice(1)) add(words[w++]!, NUMBER_WORDS[d]!);
  book.sort((a, b) => a.code.localeCompare(b.code));
  return { words: reversed, book, answer: truth.map((e) => e.id) };
}

// ---------- chapter 2: the light table ----------
const FAMILY: Record<MaskMark['kind'], string> = { crack: 'brow', chip: 'cheek', bead: 'collar', stripe: 'lappet', dent: 'eye' };
const mirror = (region: MaskRegion): MaskRegion =>
  (region.endsWith('-l') ? region.replace(/-l$/, '-r') : region.replace(/-r$/, '-l')) as MaskRegion;

function buildMask(r: Rng) {
  // All five marks of age; the forger copied two from Evelyn's drawings (right way round) and three from Marcel's prints (mirrored).
  const kinds = shuffled(Object.keys(FAMILY) as MaskMark['kind'][], r);
  const marks: MaskMark[] = kinds.map((kind) => ({ kind, region: `${FAMILY[kind]}-${r() < 0.5 ? 'l' : 'r'}` as MaskRegion }));
  const moved = new Set(shuffled(kinds, r).slice(0, 3));
  const replica = marks.map((m) => (moved.has(m.kind) ? { ...m, region: mirror(m.region) } : m));
  return { marks, replica, answer: replica.filter((m) => moved.has(m.kind)).map((m) => m.region).sort() };
}

// ---------- chapter 3: the crates ----------
const U = { big: 6, small: 3.5, plate: 0.25, jar: 1.5, bigJar: 4, statue: 2, beads: 0.2, cast: 2.5, basket: 0.8, papyrus: 0.3 };
const UNITS = [
  { name: 'صندوق كبير فاضي، بالقش', kg: U.big },
  { name: 'صندوق صغير فاضي، بالقش', kg: U.small },
  { name: 'لوح زجاج سالب ١٨×٢٤', kg: U.plate },
  { name: 'جرّة فخار صغيرة', kg: U.jar },
  { name: 'جرّة فخار كبيرة', kg: U.bigJar },
  { name: 'تمثال خشب صغير', kg: U.statue },
  { name: 'عقد خرز', kg: U.beads },
  { name: 'قالب جبس (نسخة رسم)', kg: U.cast },
  { name: 'سبت خوص', kg: U.basket },
  { name: 'ملف بردي بين لوحين', kg: U.papyrus },
];
const round1 = (n: number) => Math.round(n * 10) / 10;

function buildCrates(r: Rng) {
  const maskKg = round1(9.6 + between(0, 16, r) / 10);
  const replicaKg = round1(3 + between(0, 8, r) / 10);
  const nos = shuffled(Array.from({ length: 22 }, (_, i) => i + 3), r).slice(0, 8);
  const plates = between(36, 48, r);
  const removed = between(8, 14, r);
  const jars = between(2, 5, r), statues = between(1, 3, r), casts = between(3, 5, r);
  const crates: Crate[] = [
    { no: nos[0]!, label: 'القناع الذهبي، للمتحف المصري', big: true, items: [{ name: 'القناع', count: 1 }], declared: U.big + maskKg, weighed: U.big + replicaKg },
    { no: nos[1]!, label: 'ألواح تصوير، هشّ، لمرسيليا', big: true, items: [{ name: 'لوح زجاج سالب ١٨×٢٤', count: plates }], declared: U.big + plates * U.plate, weighed: U.big + (plates - removed) * U.plate + maskKg },
    { no: nos[2]!, label: 'فخار من المقبرة', big: true, items: [{ name: 'جرّة فخار صغيرة', count: jars }, { name: 'تمثال خشب صغير', count: statues }], declared: U.big + jars * U.jar + statues * U.statue, weighed: U.big + (jars + 1) * U.jar + statues * U.statue, note: 'زوّدنا جرّة صغيرة يوم ١٢ يناير. — الريّس' },
    { no: nos[3]!, label: 'نسخ جبس للرسم', big: false, items: [{ name: 'قالب جبس (نسخة رسم)', count: casts }], declared: U.small + casts * U.cast, weighed: U.small + (casts - 1) * U.cast, note: 'سحبت قالب أكمّل عليه الرسم. — إيفلين' },
    { no: nos[4]!, label: 'جرار التخزين', big: true, items: [{ name: 'جرّة فخار كبيرة', count: 2 }, { name: 'سبت خوص', count: 2 }], declared: 0, weighed: 0 },
    { no: nos[5]!, label: 'خرز ومشغولات', big: false, items: [{ name: 'عقد خرز', count: between(6, 12, r) }], declared: 0, weighed: 0 },
    { no: nos[6]!, label: 'بردي', big: false, items: [{ name: 'ملف بردي بين لوحين', count: between(4, 9, r) }], declared: 0, weighed: 0 },
    { no: nos[7]!, label: 'تماثيل الخدم', big: true, items: [{ name: 'تمثال خشب صغير', count: between(3, 5, r) }, { name: 'سبت خوص', count: 1 }], declared: 0, weighed: 0 },
  ];
  for (const c of crates) {
    if (!c.declared) c.declared = (c.big ? U.big : U.small) + c.items.reduce((sum, i) => sum + i.count * UNITS.find((u) => u.name === i.name)!.kg, 0);
    // The scale reads to 100 g; honest crates wobble by at most that.
    if (!c.weighed) c.weighed = c.declared + pick([0, 0, 0.1, -0.1], r);
    c.declared = round1(c.declared);
    c.weighed = round1(c.weighed);
  }
  return { crates: crates.sort((a, b) => a.no - b.no), units: UNITS, maskKg, answer: nos[1]!, maskCrate: nos[0]! };
}

// ---------- chapter 4: the tracks ----------
const half = (lo: number, hi: number, r: Rng) => lo + between(0, Math.round((hi - lo) * 2), r) / 2;
const inches = (cm: number) => {
  const q = Math.round((cm / 2.54) * 4);
  const whole = Math.floor(q / 4), frac = ['', '¼', '½', '¾'][q % 4]!;
  return `${whole}${frac}`;
};

function buildTracks(r: Rng) {
  const marcel = half(27, 29, r);
  const hartley = marcel + pick([2.5, 3], r);
  const reis = half(26.5, 28.5, r);
  const bekheet = reis + pick([-2, 2], r);
  const hassan = half(28, 29.5, r);
  const boots: Boot[] = [
    { who: 'hartley', sole: 'hob', cm: hartley },
    { who: 'marcel', sole: 'hob', cm: marcel },
    { who: 'hassan', sole: 'star', cm: hassan },
    { who: 'evelyn', sole: 'heel', cm: 24 },
    { who: 'reis', sole: 'slipper', cm: reis },
    { who: 'bekheet', sole: 'slipper', cm: bekheet },
    { who: 'younis', sole: 'bare', cm: 25 },
  ];
  const ids = shuffled(['a', 'b', 'c'] as const, r);
  const tracks: Track[] = [
    { id: ids[0]!, sole: 'star', inches: inches(hassan), note: 'ماشي لحد حافة البير. مفيش خطوة راجعة.' },
    { id: ids[1]!, sole: 'hob', inches: inches(marcel), note: 'ماشي لحد الحافة، وراجع بخطوات واسعة على البوز بس. كان بيجري.' },
    { id: ids[2]!, sole: 'slipper', inches: inches(reis), note: 'جاي من ناحية البيت، وقف على الحافة، لفّ حوالين نفسه، ورجع. فوق كل الأثرين التانيين.' },
  ];
  const byId = Object.fromEntries(tracks.map((t, i) => [t.id, (['hassan', 'marcel', 'reis'] as const)[i]])) as Record<'a' | 'b' | 'c', PersonId>;
  return { tracks: tracks.sort((a, b) => a.id.localeCompare(b.id)), boots: shuffled(boots, r), answer: byId };
}

// ---------- chapter 5: the receipt ----------
const COPTIC_MONTH = 'كيهك';
/** Kiahk 1640 began on 11 December 1923. */
const fromKiahk = (d: number): { day: number; month: 12 | 1 } => (d <= 21 ? { day: 10 + d, month: 12 } : { day: d - 21, month: 1 });
const dayKey = ({ day, month }: { day: number; month: 12 | 1 }) => `${month}-${String(day).padStart(2, '0')}`;

const ERRAND_FILLER = [
  'جاز للفوانيس من البندر', 'خيط ودوبار للتغليف', 'جواب للبوستة لمصر', 'سكر وشاي لعم بخيت', 'شمع للدارك روم',
  'تلج من المركب', 'حبر شيني للست إيفلين', 'دخان للخواجة الكبير', 'مسامير للصناديق', 'قماش أبيض لتغطية اللقى',
  'عيش من الفرن البلدي', 'جاز للموتور', 'ورق نشّاف', 'غاز للفانوس الكبير',
];

function buildReceipt(r: Rng, teamIndex: number, seed: number) {
  const kiahk = perTeam([9, 11, 13, 14, 16, 18, 20, 23, 25, 27], seed, 51, teamIndex);
  const truth = fromKiahk(kiahk);
  const naive = { day: kiahk, month: 12 as const };
  const days: { day: number; month: 12 | 1 }[] = [];
  for (let d = 18; d <= 31; d++) days.push({ day: d, month: 12 });
  for (let d = 1; d <= 9; d++) days.push({ day: d, month: 1 });
  const same = (a: { day: number; month: number }, b: { day: number; month: number }) => a.day === b.day && a.month === b.month;
  const free = shuffled(days.filter((d) => !same(d, truth) && !same(d, naive)), r);
  const metwalli = 'مشوار الحاج متولي الدهّاب';
  const errands = [
    { ...truth, text: `${metwalli}، للخواجة مارسيل` },
    // The trap: reading Kiahk as if it were December lands on Evelyn's errand.
    { ...(naive.day >= 18 ? naive : free.pop()!), text: `${metwalli}، للست إيفلين` },
    { ...free.pop()!, text: `${metwalli}، لمستر هارتلي (سلسلة الساعة)` },
    { ...free.pop()!, text: `${metwalli}، لأبويا الريّس (خاتم أمي)` },
    ...free.slice(0, 12).map((d, i) => ({ ...d, text: ERRAND_FILLER[i]! })),
  ].map((e) => ({ day: dayKey(e), text: e.text, at: e.month === 1 ? 100 + e.day : e.day }));
  errands.sort((a, b) => a.at - b.at);
  return {
    coptic: `${arDigits(kiahk)} ${COPTIC_MONTH} ${arDigits(1640)} للشهداء`,
    errands: errands.map(({ day, text }): Errand => ({ day, text })),
    answer: truth,
  };
}

// ---------- chapter 6: the last plate ----------
/** Length of a 2 m pole's shadow at Luxor (25.7°N) on 13 January 1924; solar noon falls at 11:58 local time. */
export function shadowMetres(minutes: number) {
  const rad = Math.PI / 180;
  const lat = 25.7 * rad, dec = -21.5 * rad;
  const hourAngle = ((minutes - (11 * 60 + 58)) / 4) * rad;
  const sinH = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle);
  return 2 / Math.tan(Math.asin(sinH));
}
const hhmm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const TABLE_FROM = 14 * 60, TABLE_TO = 16 * 60 + 30;

function buildShadow(teamIndex: number, seed: number) {
  const table: ShadowRow[] = [];
  for (let t = TABLE_FROM; t <= TABLE_TO; t += 15) table.push({ time: hhmm(t), metres: round1(shadowMetres(t)) });
  const at = perTeam([15 * 60, 15 * 60 + 15, 15 * 60 + 30, 15 * 60 + 45, 16 * 60, 16 * 60 + 15], seed, 61, teamIndex);
  const target = round1(shadowMetres(at));
  // The tip on the half-metre grid closest to the table length, pointing north-east as an afternoon shadow does.
  let best: [number, number] = [0, 0], err = Infinity;
  for (let x = 1; x <= 26; x++) for (let y = 1; y <= 26; y++) {
    const dx = x / 2, dy = y / 2, ang = Math.atan2(dy, dx) * (180 / Math.PI);
    if (ang < 28 || ang > 62) continue;
    const e = Math.abs(Math.hypot(dx, dy) - target);
    if (e < err) { err = e; best = [dx, dy]; }
  }
  return { tip: best, table, answer: hhmm(at) };
}

// ---------- state ----------
export interface TeamState {
  step: number;
  wrong: number;
  plate: number;
  telegram: ReturnType<typeof buildTelegram>;
  mask: ReturnType<typeof buildMask>;
  crates: ReturnType<typeof buildCrates>;
  tracks: ReturnType<typeof buildTracks>;
  receipt: ReturnType<typeof buildReceipt>;
  shadow: ReturnType<typeof buildShadow>;
  ending: 'solved' | 'late' | null;
}

function createTeam({ teamIndex, seed }: { teamIndex: number; seed: number }): TeamState {
  const r = rng(seed + (teamIndex + 1) * 104729);
  const plate = perTeam(PLATES, seed, 11, teamIndex);
  return {
    step: 0,
    wrong: 0,
    plate,
    telegram: buildTelegram(plate, r),
    mask: buildMask(r),
    crates: buildCrates(r),
    tracks: buildTracks(r),
    receipt: buildReceipt(r, teamIndex, seed),
    shadow: buildShadow(teamIndex, seed),
    ending: null,
  };
}

const PEOPLE: PersonId[] = ['hartley', 'marcel', 'evelyn', 'hassan', 'reis', 'younis', 'bekheet'];

function evidence(s: TeamState): Evidence {
  switch (s.step) {
    case 0: return { telegram: { words: s.telegram.words, book: s.telegram.book } };
    case 1: return { lightTable: { plate: s.plate, marks: s.mask.marks, replica: s.mask.replica, band: 'nfr-mrt' } };
    case 2: return { crates: { units: s.crates.units, crates: s.crates.crates, maskKg: s.crates.maskKg } };
    case 3: return { tracks: { tracks: s.tracks.tracks, boots: s.tracks.boots } };
    case 4: return { receipt: { coptic: s.receipt.coptic, errands: s.receipt.errands } };
    case 5: return { shadow: { tip: s.shadow.tip, table: s.shadow.table } };
    case 6: return { report: { people: PEOPLE } };
    default: return {};
  }
}

// ---------- reveals ----------
function reveals(s: TeamState): Reveal[] {
  const crate = arDigits(s.crates.answer), maskCrate = arDigits(s.crates.maskCrate);
  const { day, month } = s.receipt.answer;
  const date = `${arDigits(day)} ${month === 12 ? 'ديسمبر' : 'يناير'}`;
  const time = arDigits(s.shadow.answer);
  const all: Reveal[] = [
    { title: 'STOP ALL SEALING · THE FACE IS FALSE', text: `البرقية اتفكّت: «وقّفوا التشميع. الوش مزيّف. قارنوا باللوح الزجاج رقم ${arDigits(s.plate)}.» حسن لبيب بعتها الساعة ٢:٤٠ الضهر، قبل ما يتلاقى في قاع البير بساعة ونص.` },
    { title: 'الوش معكوس', text: 'لما اللوح اتعدل على النوتش، تلات علامات زمن في القناع اللي في الصندوق طلعوا في الناحية التانية، واتنين في مكانهم. اللي عمل النسخة نقل من حاجتين: رسومات إيفلين المعدولة، وصور مطبوعة من اللوح بالمقلوب. وصلّح الكتابة علشان تتقري. ده مش القناع اللي طلع من المقبرة. والصور المطبوعة دي مفيش غير اتنين بيطبعوها: مارسيل في الدارك روم، وإيفلين للرسم.' },
    { title: `الصندوق رقم ${crate}`, text: `صندوق القناع (رقم ${maskCrate}) ناقص أكتر من ستة كيلو: جواه جبس ودهب ورق. وصندوق ألواح التصوير رقم ${crate}، اللي رايح مرسيليا باسم مارسيل، زيادة بوزن القناع بالظبط بعد ما اتشال منه شوية ألواح. القناع الحقيقي متغلّف بين الزجاج.` },
    { title: 'تلات آثار على الحافة', text: 'أثر حسن رايح للبير ومارجعش. أثر جزمة بمسامير، مقاسها مقاس مارسيل مش مستر هارتلي، رايح وراجع جري. وأثر مداس الريّس عبد الصمد فوقهم الاتنين، الفجر. الريّس لقى حسن الأول، ونزل له، وماقالش لحد على حاجة لقاها في الرمل.' },
    { title: `${date}: ورق الدهب`, text: `الإيصال اللي كان في جيب الريّس: ٤٠ ورقة دهب من عند الحاج متولي. التاريخ القبطي بيقابل ${date}، ويومها يونس كتب في كشكوله إنه راح للحاج متولي «للخواجة مارسيل». الريّس خبّى الإيصال علشان كان فاكر ابنه متورّط. يونس مايعرفش حاجة: افتكره ورق لتذهيب البراويز.` },
    { title: `الساعة ${time}`, text: `آخر لوح في شاسيه مارسيل رقم ٧ اتحمّض: فتحة البير، والشاخص، وظلّه. طول الظل بيقول إن الصورة اتاخدت الساعة ${time}. مارسيل قال إنه كان في الدارك روم من ٣ لـ ٦. كان واقف على الحافة، ومعاه الكاميرا، في نفس اللحظة اللي ساعة حسن وقفت فيها.` },
    { title: 'القضية اتقفلت', text: `مركز قنا وقّف المركب «دلتا» على الرصيف، والصندوق رقم ${crate} اتفتح قدّام المأمور: القناع الحقيقي، ملفوف في قماش أسود بين ألواح الزجاج. مارسيل دونوا اتقبض عليه على السلم. وحسن لبيب صحي في مستشفى الأقصر، وأول كلمة قالها: «قال لي محدش بيفتّش صندوق إزاز».` },
  ];
  return all.slice(0, Math.min(s.step, CHAPTERS));
}

function view(s: TeamState): GoldenView {
  return {
    step: s.step,
    reveals: reveals(s),
    evidence: s.step < CHAPTERS ? evidence(s) : {},
    wrong: s.wrong,
    ending: s.ending,
  };
}

// ---------- checks ----------
const DEVICE: Record<string, string> = {
  telegram: 'codebook', mirror: 'lighttable', crate: 'scale', tracks: 'sketch', receipt: 'almanac', shadow: 'darkroom', report: 'telegraph',
};
const DEVICE_LABEL: Record<string, string> = {
  codebook: 'كتاب الشفرة', lighttable: 'ترابيزة النور', scale: 'الميزان', sketch: 'كراسة الرسم', almanac: 'النتيجة', darkroom: 'الدارك روم', telegraph: 'التلغراف',
};
const STEP_OF: Record<string, number> = { telegram: 0, mirror: 1, crate: 2, tracks: 3, receipt: 4, shadow: 5, report: 6 };
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

const stale: ActionOutcome = { correct: false, note: 'الفصل ده اتقفل خلاص.' };
const isPerson = (v: unknown): v is PersonId => typeof v === 'string' && (PEOPLE as string[]).includes(v);

function act(s: TeamState, raw: unknown): ActionOutcome {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const type = String(a.type);
  const step = own(STEP_OF, type) ? STEP_OF[type] : undefined;
  if (step === undefined || s.ending || step !== s.step) return stale;

  let miss: string | null = null;
  switch (type) {
    case 'telegram': {
      const ids = Array.isArray(a.ids) ? a.ids.map(String).slice(0, 8) : [];
      if (ids.length !== 5) miss = 'البرقية خمس كلمات. اختاروا معنى لكل كلمة.';
      else if (ids.join() !== s.telegram.answer.join()) {
        const naive = s.telegram.book.filter((e) => s.telegram.words.includes(e.code)).map((e) => e.id);
        miss = ids.some((id) => naive.includes(id))
          ? 'الرسالة كده مش راكبة على بعضها: مفتش بيبعت «اشحنوا» وبعدها بيطلب مقارنة؟ اقروا الصفحة الأولى من الكتاب.'
          : 'مش ده نص البرقية. كل كلمة ليها معنى واحد بس في الكتاب.';
      }
      break;
    }
    case 'mirror': {
      const regions = Array.isArray(a.regions) ? [...new Set(a.regions.map(String))].sort() : [];
      if (regions.length !== 3) miss = 'علّموا على تلات علامات بالظبط.';
      else if (regions.includes('band')) miss = 'الكتابة في الاتنين بتتقري صح لما اللوح يتعدل. اتأكدوا من النوتش قبل ما تقارنوا.';
      else if (regions.join() !== s.mask.answer.join()) miss = 'مش دي التلات علامات. عدلوا اللوح الأول على النوتش، وبعدين قارنوا مكان كل علامة.';
      break;
    }
    case 'crate': {
      const no = Number(a.no);
      if (no === s.crates.maskCrate) miss = 'ده الصندوق اللي فيه النسخة. القناع الحقيقي راح فين؟ دوّروا على وزن زيادة مالوش تفسير.';
      else if (no !== s.crates.answer) miss = 'الصندوق ده وزنه طالع مظبوط، أو فرقه متفسّر في الهامش.';
      break;
    }
    case 'tracks': {
      if (!isPerson(a.a) || !isPerson(a.b) || !isPerson(a.c)) miss = 'اختاروا صاحب كل أثر.';
      else if (a.a !== s.tracks.answer.a || a.b !== s.tracks.answer.b || a.c !== s.tracks.answer.c)
        miss = 'مش كل الآثار في مكانها. نوع النعل الأول، وبعدين حوّلوا البوصة لسنتي (البوصة ٢٫٥٤ سم).';
      break;
    }
    case 'receipt': {
      const day = Number(a.day), month = Number(a.month);
      const t = s.receipt.answer;
      if (!(day === t.day && month === t.month)) miss = 'التاريخ ده مش اليوم اللي في الإيصال. أول كيهك مش أول ديسمبر: بصّوا على النتيجة.';
      break;
    }
    case 'shadow':
      if (normAnswer(a.time) !== normAnswer(s.shadow.answer)) miss = 'الظل ده طوله مختلف. قيسوا من رجل الشاخص لطرف الظل على المربعات (المربع متر).';
      break;
    case 'report': {
      if (!isPerson(a.culprit) || !isPerson(a.hid)) miss = 'كمّلوا التقرير.';
      else if (a.culprit !== 'marcel') miss = 'المأمور مش مقتنع: الشخص ده عنده اللي يثبت إنه ماكانش على الحافة.';
      else if (Number(a.crate) !== s.crates.answer) miss = 'الصندوق اللي في التقرير مش اللي فيه القناع.';
      else if (normAnswer(a.time) !== normAnswer(s.shadow.answer)) miss = 'الساعة في التقرير مش ساعة اللوح الأخير.';
      else if (a.hid !== 'reis') miss = 'مين اللي خبّى الإيصال؟ راجعوا جيوب المعاطف.';
      break;
    }
  }

  if (miss) {
    s.wrong += 1;
    const out: ActionOutcome = { correct: false, note: miss };
    // The first miss on a chapter is free; after that the instrument is put away for a while, longer each time.
    if (s.wrong >= 2) {
      const device = DEVICE[type]!;
      out.lock = { device, label: DEVICE_LABEL[device]!, ms: Math.min(30_000 * (s.wrong - 1), 120_000) };
    }
    return out;
  }

  s.step += 1;
  s.wrong = 0;
  const out: ActionOutcome = { correct: true, chapterCompleted: true, pager: PAGER[s.step - 1] };
  if (s.step === CHAPTERS) s.ending = 'solved';
  return out;
}

/** Story that arrives on the team's pager as each chapter closes: the people behind the evidence. */
const PAGER: string[][] = [
  ['مكتب التلغراف في الأقصر: البرقية دي اتبعتت من «بيت البعثة» مع الولد يونس، ابن الريّس.'],
  ['إيفلين هارتلي: أنا اللي بعت جواب من غير إمضا لمصلحة الآثار. خالي مديون، والممول في لندن عايز القناع. خفت.'],
  ['الريّس عبد الصمد: الصناديق اتقفلت امبارح بالليل. الخواجة مارسيل قال إن صندوق الزجاج بتاعه، ومحدش يلمسه.'],
  ['عم بخيت الطبّاخ: الريّس صحّاني الفجر وإيده فيها رمل ودم. قال «حسن أفندي وقع». وشه كان شايل همّ أكبر من كده.'],
  ['يونس: أنا جبت الورق للخواجة مارسيل. قال لي ده للبراويز. أبويا ضربني لما لقى الإيصال، وقال لي ماتجيبش سيرة.'],
  ['مستر هارتلي: مارسيل عليه ديون قمار في مصر لتاجر اسمه كومباس. أنا كنت عارف. ماكنتش فاكر إنه يوصل لكده.'],
  [],
];

const PROGRESS: { label: string; hints: string[] }[] = [
  { label: 'الفصل ١: البرقية', hints: ['أول صفحة في كتاب الشفرة فيها قاعدة لرسايل المفتشين.', 'اقلبوا حروف كل كلمة في البرقية، وبعدين دوّروا عليها في الكتاب.', 'أول كلمتين: STOP ALL SEALING · THE FACE IS FALSE. والأخيرة رقم اللوح.'] },
  { label: 'الفصل ٢: ترابيزة النور', hints: ['اللوح سالب ومحطوط مقلوب. شغّلوا «اعكس الألوان»، واقلبوه لحد ما النوتش ييجي في الركن اللي فوق على اليمين.', 'لما اللوح يتعدل، الكتابة هتتقري زي اللي على القناع. قارنوا مكان كل علامة زمن (شرخ، خرزة ناقصة، شطفة...).', 'فيه خمس علامات. اتنين في مكانهم الصح، وتلاتة في الناحية العكس. علّموا التلاتة دول بس.'] },
  { label: 'الفصل ٣: الميزان', hints: ['احسبوا الوزن المفروض لكل صندوق من الكشف ووزن الوحدة، وقارنوه بالميزان.', 'تجاهلوا فرق ١٠٠ جرام، وتجاهلوا أي فرق متفسّر في الهامش.', 'صندوق ناقص وصندوق زايد. القناع الحقيقي في اللي زايد.'] },
  { label: 'الفصل ٤: الآثار', hints: ['كل أثر ليه نوع نعل: مسامير، نجمة في الكعب، مداس، كعب صغير، حافي.', 'إيفلين كاتبة الطول بالبوصة. اضربوا في ٢٫٥٤ تطلع سنتي، وقارنوه بمقاسات الجزم.', 'النجمة نعل حسن. المسامير عند اتنين، والطول بيفرّق بينهم. والمداس عند اتنين برضه.'] },
  { label: 'الفصل ٥: الإيصال', hints: ['الإيصال بالتقويم القبطي. النتيجة بتقول أول كيهك ١٦٤٠ وقع يوم إيه.', 'أول كيهك = ١١ ديسمبر. يعني كيهك ٥ = ١٥ ديسمبر، وكيهك ٢٢ = ١ يناير.', 'لما تحوّلوا التاريخ، دوّروا عليه في كشكول يونس.'] },
  { label: 'الفصل ٦: اللوح الأخير', hints: ['الشاخص طوله ٢ متر، والمربعات متر في متر. اقيسوا الظل من رجل الشاخص لطرفه.', 'الظل مايل: عدّوا كام متر ناحية الشرق وكام ناحية الشمال، وطول الظل = الجذر التربيعي لمجموع مربعاتهم.', 'قارنوا الطول بجدول إيفلين واختاروا أقرب ساعة.'] },
  { label: 'الفصل ٧: التقرير', hints: ['كل خانة في التقرير اتجابت في فصل قبل كده: راجعوا ملف القضية.', 'الفاعل صاحب الجزمة بالمسامير اللي مقاسها اتطابق. والصندوق اللي وزنه زايد. والساعة من الظل. واللي خبّى الإيصال كان في جيبه.'] },
];

const PERSON_NAME: Record<PersonId, string> = {
  hartley: 'إدموند هارتلي', marcel: 'مارسيل دونوا', evelyn: 'إيفلين', hassan: 'حسن لبيب', reis: 'الريّس عبد الصمد', younis: 'يونس', bekheet: 'عم بخيت',
};
const REGION_NAME: Record<string, string> = {
  brow: 'الحاجب', cheek: 'الخد', collar: 'العقد', lappet: 'طرف النمس', eye: 'العين',
};

function answers(s: TeamState) {
  const region = (r: string) => `${REGION_NAME[r.slice(0, -2)]} ${r.endsWith('-l') ? 'الشمال' : 'اليمين'}`;
  const { day, month } = s.receipt.answer;
  const crate = `صندوق رقم ${s.crates.answer}`;
  const t = s.tracks.answer;
  return [
    s.telegram.answer.map((id) => s.telegram.book.find((e) => e.id === id)!.meaning).join(' · '),
    `علّموا: ${s.mask.answer.map(region).join('، ')}`,
    crate,
    (['a', 'b', 'c'] as const).map((k) => `الأثر ${k.toUpperCase()}: ${PERSON_NAME[t[k]]}`).join('، '),
    `${day} ${month === 12 ? 'ديسمبر' : 'يناير'}`,
    s.shadow.answer,
    `الفاعل مارسيل دونوا، ${crate}، الساعة ${s.shadow.answer}، اللي خبّى الإيصال الريّس عبد الصمد`,
  ].map((text, i) => ({ stepId: `c${i}`, label: PROGRESS[i]!.label, text }));
}

export const goldenFace: ScenarioServer<TeamState> = {
  answers,
  id: 'golden-face',
  openingPager: ['مصلحة الآثار، مكتب قنا: المفتش حسن لبيب اتلقى في قاع بير المقبرة، عايش ومش بيتكلم. المركب بيقوم الضهر بالصناديق. محدش يتشمّع قبل ما توصلوا.'],
  createTeam,
  view,
  act,
  progress: (s) =>
    s.step >= CHAPTERS ? { stepId: 'done', label: 'القضية اتقفلت', hints: [] } : { stepId: `c${s.step}`, ...PROGRESS[s.step]! },
  timeUp(s) {
    s.ending = 'late';
  },
  deviceOf: (raw) => {
    const t = raw && typeof raw === 'object' ? String((raw as { type?: unknown }).type) : '';
    return own(DEVICE, t) ? DEVICE[t]! : null;
  },
};
