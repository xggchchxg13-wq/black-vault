// SERVER ONLY. Answers live here; the web app must never import this folder.
// Story bible: design/perfumers-will/story.md · answer key: design/perfumers-will/solution.md
import type { ActionOutcome, ScenarioServer } from '@bv/engine';
import { arDigits, between, normAnswer, pick, rng, shuffled, type Rng } from '@bv/engine';
import type { Chart, Claim, Evidence, Pin, Reveal, Ticket, WillView } from '../shared.ts';

export const CHAPTERS = 6;
const AR = ['ا', 'ب', 'ت', 'ج', 'ح', 'خ', 'د', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ع', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'];
const GR = 'αβγδεζηθικλμνξοπρστυφχψω'.split('');
export const ESSENCES = ['ياسمين', 'صندل', 'عنبر', 'مسك', 'ورد', 'نعناع', 'ليمون', 'قرنفل', 'لبان', 'فل', 'نرجس', 'زعفران'];
export const STATIONS = ['الشاطبي', 'كامب شيزار', 'الإبراهيمية', 'سبورتنج', 'كليوباترا', 'سيدي جابر', 'رشدي', 'بولكلي', 'جناكليس', 'سان استفانو', 'فيكتوريا', 'مصطفى باشا'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const PEOPLE = [
  { id: 'stavros', name: 'ستافروس كالوجيروبولوس' },
  { id: 'mahmoud', name: 'المعلّم محمود عبد العال' },
  { id: 'fotini', name: 'فوتيني' },
  { id: 'maryam', name: 'مريم عبد الله' },
];
const fold = (ch: string) => (/[أإآ]/.test(ch) ? 'ا' : ch === 'ة' ? 'ه' : ch === 'ى' ? 'ي' : ch);
const dateAr = (d: number, m: number) => `${arDigits(d)} ${MONTHS[m - 1]}`;

// ---------- 1 · the note in Greek letters ----------
function buildNote(r: Rng) {
  const greek = shuffled(GR, r);
  // A plain object, not a Map: team state is saved as JSON.
  const enc: Record<string, string> = Object.fromEntries(AR.map((a, i) => [a, greek[i]!]));
  const chart: Chart = AR.map((a) => [enc[a]!, a]);
  const [notHere, here] = shuffled(ESSENCES, r);
  const text = `يا ابني، المفتاح مش في ال${notHere}. المفتاح في ال${here}.`;
  const encoded = [...text].map((ch) => (ch === '،' ? ',' : enc[fold(ch)] ?? ch)).join('');
  return { chart: shuffled(chart, r), enc, greek: encoded, shelf: shuffled(ESSENCES, r), answer: here!, decoy: notHere! };
}

// ---------- 2 · the winter formula ----------
const FORMULA = ['ياسمين', 'عنبر', 'ليمون', 'صندل'];
function buildFormula(r: Rng) {
  for (;;) {
    const summer = [between(2, 5, r), between(1, 3, r), pick([2, 4, 6], r), between(1, 4, r)];
    const winter = [summer[0]!, summer[1]! * 2, summer[2]! / 2, summer[3]!];
    const sum = winter.reduce((a, b) => a + b, 0);
    const ks = [2, 3, 4, 5].filter((k) => sum * k >= 24 && sum * k <= 60);
    if (!ks.length) continue;
    const k = pick(ks, r);
    return { summer, drops: sum * k, answer: winter.map((x) => x * k) };
  }
}

// ---------- 3 · the tram tickets ----------
function buildTickets(r: Rng) {
  const st = shuffled(STATIONS.map((_, i) => i), r);
  const ritualStation = st[0]!, homeStation = st[1]!;
  const day = between(1, 28, r), month = pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12], r);
  const years = shuffled([1946, 1947, 1948, 1949, 1950, 1951, 1952, 1953, 1954, 1955], r);
  const used = new Set([`${day}-${month}`]);
  const freshDate = (): [number, number] => {
    for (;;) {
      const d = between(1, 28, r), m = between(1, 12, r);
      if (!used.has(`${d}-${m}`)) {
        used.add(`${d}-${m}`);
        return [d, m];
      }
    }
  };
  const tickets: Omit<Ticket, 'id'>[] = years.slice(0, 6).map((year) => ({ year, day, month, station: ritualStation }));
  for (let i = 0; i < 3; i++) {
    const [d, m] = freshDate();
    tickets.push({ year: pick(years, r), day: d, month: m, station: homeStation });
  }
  for (const s of st.slice(2, 7)) {
    const [d, m] = freshDate();
    tickets.push({ year: pick(years, r), day: d, month: m, station: s });
  }
  const ids = shuffled(Array.from({ length: tickets.length }, (_, i) => `k${i + 1}`), r);
  return {
    tickets: shuffled(tickets, r).map((t, i) => ({ ...t, id: ids[i]! })) as Ticket[],
    answer: { station: ritualStation, day, month },
    homeStation,
  };
}

// ---------- 4 · the music box ----------
export const COLS = 16;
function buildMusicbox(r: Rng) {
  for (;;) {
    const d = Array.from({ length: 4 }, () => between(1, 8, r));
    const s = d.join('');
    const rots = [1, 2, 3].map((k) => [...d.slice(k), ...d.slice(0, k)].join(''));
    if (rots.includes(s)) continue;
    const notch = pick([2, 4, 6], r);
    const pins: Pin[] = Array.from({ length: 8 }, (_, i) => ({ col: (notch + 2 * i) % COLS, tooth: d[i % 4]!, bent: false }));
    for (const col of shuffled([1, 3, 5, 7, 9, 11, 13, 15], r).slice(0, 2)) pins.push({ col, tooth: between(1, 8, r), bent: true });
    // What you read if you start at the cylinder's left edge instead of the mark.
    const fromEdge = pins.filter((p) => !p.bent).sort((a, b) => a.col - b.col).slice(0, 4).map((p) => p.tooth).join('');
    return { notch, pins: pins.sort((a, b) => a.col - b.col), answer: s, rotations: rots, fromEdge };
  }
}

// ---------- 5 · the claims in lemon ink ----------
function buildClaims(r: Rng, t: ReturnType<typeof buildTickets>, m: ReturnType<typeof buildMusicbox>) {
  const nos = shuffled(Array.from({ length: 300 }, (_, i) => 100 + i), r).slice(0, 4);
  const date = dateAr(t.answer.day, t.answer.month);
  const station = STATIONS[t.answer.station]!;
  let wrongDay = t.answer.day, wrongMonth = t.answer.month;
  while (wrongDay === t.answer.day && wrongMonth === t.answer.month) [wrongDay, wrongMonth] = [between(1, 28, r), between(1, 12, r)];
  const wrongNumber = pick(m.rotations, r);
  const byId: Record<string, Omit<Claim, 'no'>> = {
    stavros: {
      text: 'أنا من دم العيلة. جدّي وأبو الخواجة كانوا إخوات، ومعايا ورق مختوم من أثينا. القانون في صفّي، والمحل لازم يتباع قبل ما الدنيا تبوظ أكتر.',
      ink: '',
    },
    mahmoud: {
      text: 'عشرين سنة واقف ورا البنك ده. أنا اللي بفرق بين الصندل الهندي والمغشوش من ريحته. المحل من غيري يقفل في شهر.',
      ink: `كان اسمه يحيى؛ سمعته مرة بيكلّم نفسه في المخزن. وكل سنة يوم ${date} كان بيقفل بدري. ورقمه في الملجأ ${arDigits(wrongNumber)}.`,
    },
    fotini: {
      text: 'أنا في البيت ده من سنة ١٩٢٥. أنا اللي كنت بعمل له الأكل وهو صغير، وكان بيعيط بالليل وينادي على أمه بالعربي.',
      ink: `الخواجة كوستا قال لي السر قبل ما يموت: اسمه يحيى، ورقمه ${arDigits(m.answer)}. يوم ما جه البيت كان ${dateAr(wrongDay, wrongMonth)}.`,
    },
    maryam: {
      text: 'أنا مش من العيلة، ولا بشتغل في المحل غير من سنتين. بس هو اللي علّمني إن الريحة بتفتكر اللي الناس بتنساه.',
      ink: `عمّ يحيى كان بياخدني كل سنة يوم ${date} في الترام لمحطة ${station}، ويقف قدام باب الملجأ ويقول: «أنا كنت رقم ${arDigits(m.answer)}، وإنتي رقم ٤٢٠٧».`,
    },
  };
  const order = shuffled(PEOPLE.map((p) => p.id), r);
  const claims = order.map((id, i) => ({ no: nos[i]!, ...byId[id]! }));
  const noOf = Object.fromEntries(order.map((id, i) => [id, nos[i]!])) as Record<string, number>;
  return { claims, answer: noOf.maryam!, noOf };
}

// ---------- state ----------
export interface TeamState {
  step: number;
  wrong: number;
  note: ReturnType<typeof buildNote>;
  formula: ReturnType<typeof buildFormula>;
  tickets: ReturnType<typeof buildTickets>;
  musicbox: ReturnType<typeof buildMusicbox>;
  claims: ReturnType<typeof buildClaims>;
  ending: 'heir' | 'late' | null;
}

function createTeam({ teamIndex, seed }: { teamIndex: number; seed: number }): TeamState {
  const r = rng(seed + (teamIndex + 1) * 6151);
  const note = buildNote(r);
  const formula = buildFormula(r);
  const tickets = buildTickets(r);
  const musicbox = buildMusicbox(r);
  return { step: 0, wrong: 0, note, formula, tickets, musicbox, claims: buildClaims(r, tickets, musicbox), ending: null };
}

/** The name on the label, in this team's chart: ي ح ي ى. */
function labelAnswer(s: TeamState) {
  return ['ي', 'ح', 'ي', 'ي'].map((a) => s.note.enc[a]!);
}

function evidence(s: TeamState): Evidence {
  switch (s.step) {
    case 0: return { note: { greek: s.note.greek, chart: s.note.chart, shelf: s.note.shelf } };
    case 1:
      return {
        formula: {
          essences: FORMULA,
          summer: s.formula.summer,
          rule: 'في الشتا (من نوفمبر لفبراير): العنبر ضعف، والليمون النص.',
          drops: s.formula.drops,
          batchDate: 'آخر دفعة اتعملت ليلة ١ نوفمبر ١٩٥٦',
        },
      };
    case 2: return { tickets: { tickets: s.tickets.tickets, stations: STATIONS } };
    case 3: return { musicbox: { cols: COLS, notch: s.musicbox.notch, pins: s.musicbox.pins, lid: 'الرقم اللي ماتنساهوش' } };
    case 4: return { claims: { claims: s.claims.claims } };
    case 5: return { label: { chart: s.note.chart, people: PEOPLE } };
    default: return {};
  }
}

function reveals(s: TeamState): Reveal[] {
  const t = s.tickets.answer;
  const date = dateAr(t.day, t.month);
  const station = STATIONS[t.station]!;
  const no = arDigits(s.musicbox.answer);
  const all: Reveal[] = [
    { title: `المفتاح في إزازة ال${s.note.answer}`, text: `الورقة عربي، بس مكتوبة بحروف يوناني، بخط الخواجة نفسه: «يا ابني، المفتاح مش في ال${s.note.decoy}. المفتاح في ال${s.note.answer}.» واحد يوناني اتولد في أثينا، ليه بيفكّر بالعربي وهو بيكتب لنفسه؟` },
    { title: 'تركيبة الشتا', text: `الدرج اتفتح على ${arDigits(s.formula.drops)} نقطة بالظبط. جوّاه: الوصية، وعلبة صفيح فيها تذاكر ترام قديمة، وصندوق موسيقى صغير. الوصية سطر واحد بخطّه: «المحل وتركيبة نسمة البحر للّي يعرف اسمي.»` },
    { title: `${station}، يوم ${date}`, text: `ست تذاكر من ست سنين مختلفة، في نفس اليوم ونفس المحطة. الأستاذ فهمي: «جنب محطة ${station} فيه ملجأ الرحمة للأيتام. الخواجة كان بيبعت لهم ريحة كل عيد.»` },
    { title: `رقم ${no}`, text: `دفتر ملجأ الرحمة، سنة ١٩١٩: «رقم ${no}: يحيى، ١١ سنة، أبوه وأمه ماتوا في الحمّى. خرج يوم ${date} مع الخواجة كوستا كالوجيروبولوس العطّار.» ابن كوستا، يني، كان مات بالتيفود في نفس الشهر. الخواجة يني ما كانش يوناني. كان يحيى، وعاش ٣٧ سنة باسم ولد مات.` },
    { title: `الطلب رقم ${arDigits(s.claims.answer)}: مريم`, text: 'مريم عبد الله، ١٩ سنة، من نفس الملجأ. هو اللي صرف على تعليمها، وكانت بتركب معاه الترام كل سنة. هي الوحيدة اللي كتبت بالليمون صح، زي ما علّمها. ومحمود وفوتيني عرفوا الاسم بس، من غير الحكاية. أما ستافروس: لو يني ما كانش ابن كوستا، يبقى مالوش دم في الحكاية أصلًا.' },
    { title: 'يحيى', text: 'الأستاذ فهمي قرا الوصية قدام الكل، واللوحة اتكتبت بحروف الخواجة. ستافروس ركب المركب يوم الخميس لوحده.' },
  ];
  return all.slice(0, Math.min(s.step, CHAPTERS));
}

function view(s: TeamState): WillView {
  return { step: s.step, reveals: reveals(s), evidence: s.step < CHAPTERS ? evidence(s) : {}, wrong: s.wrong, ending: s.ending };
}

const DEVICE: Record<string, string> = { bottle: 'notebook', formula: 'bench', ticket: 'tin', musicbox: 'musicbox', claim: 'lamp', label: 'typewriter' };
const DEVICE_LABEL: Record<string, string> = { notebook: 'الرف', bench: 'بنك التركيب', tin: 'علبة التذاكر', musicbox: 'صندوق الموسيقى', lamp: 'اللمبة', typewriter: 'الآلة الكاتبة' };
const STEP_OF: Record<string, number> = { bottle: 0, formula: 1, ticket: 2, musicbox: 3, claim: 4, label: 5 };
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const stale: ActionOutcome = { correct: false, note: 'الخطوة دي اتقفلت خلاص.' };

function act(s: TeamState, raw: unknown): ActionOutcome {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const type = String(a.type);
  const step = own(STEP_OF, type) ? STEP_OF[type] : undefined;
  if (step === undefined || s.ending || step !== s.step) return stale;

  let miss: string | null = null;
  switch (type) {
    case 'bottle': {
      const e = String(a.essence ?? '');
      if (!ESSENCES.includes(e)) miss = 'اختاروا إزازة من على الرف.';
      else if (e === s.note.decoy) miss = 'الكلمة دي في الورقة فعلًا، بس اقروا الجملة لآخرها.';
      else if (e !== s.note.answer) miss = 'الإزازة دي فاضية. فكّوا الحروف حرف حرف من الجدول.';
      break;
    }
    case 'formula': {
      const d = Array.isArray(a.drops) ? a.drops.map(Number) : [];
      const ans = s.formula.answer;
      const total = d.reduce((x, y) => x + y, 0);
      if (d.length !== 4 || d.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) miss = 'حطّوا عدد نقط لكل إزازة.';
      else if (d.every((x, i) => x === ans[i])) break;
      else if (total !== s.formula.drops) miss = `الفلاكون بياخد ${arDigits(s.formula.drops)} نقطة بالظبط، ولا نقطة زيادة ولا ناقصة.`;
      else if (d.every((x, i) => x * s.formula.summer.reduce((p, q) => p + q, 0) === s.formula.summer[i]! * total)) miss = 'دي تركيبة الصيف. الدفعة دي اتعملت في نوفمبر.';
      else miss = 'الريحة مش مظبوطة. خلّوا النسب زي الكارت بعد تعديل الشتا، وبعدين كبّروها لحد ما الفلاكون يتملي.';
      break;
    }
    case 'ticket': {
      const st = Number(a.station), day = Number(a.day), month = Number(a.month);
      const t = s.tickets.answer;
      if (![st, day, month].every(Number.isInteger) || st < 0 || st >= STATIONS.length || day < 1 || day > 31 || month < 1 || month > 12) miss = 'اختاروا محطة ويوم وشهر.';
      else if (st === s.tickets.homeStation && st !== t.station) miss = 'المحطة دي متكررة، بس كل مرة في يوم مختلف. دوّروا على اليوم اللي بيرجع كل سنة.';
      else if (st !== t.station) miss = 'المحطة دي مش اللي بيرجع لها.';
      else if (day !== t.day || month !== t.month) miss = 'المحطة صح، بس التاريخ لأ. بصّوا على الخرم في اليوم والشهر.';
      break;
    }
    case 'musicbox': {
      const n = normAnswer(a.number);
      if (!/^\d+$/.test(n)) miss = 'اكتبوا الرقم.';
      else if (n === s.musicbox.answer) break;
      else if (n.length !== 4) miss = 'فيه دبابيس معووجة مابتضربش، وفيه لحن بيتعاد مرتين. الرقم ٤ خانات.';
      else if (s.musicbox.rotations.includes(n)) miss = 'الأرقام صح بس البداية غلط. الصندوق بيبتدي يلعب من العلامة.';
      else miss = 'مش ده. كل سنّة في المشط عليها رقم، والدبوس بيضرب السنّة اللي قصاده.';
      break;
    }
    case 'claim': {
      const no = Number(a.no);
      const c = s.claims;
      if (!c.claims.some((x) => x.no === no)) miss = 'اختاروا طلب من الأربعة.';
      else if (no === c.noOf.stavros) miss = 'الجواب ده مافيهوش ولا حرف بالليمون. صاحبه ماكانش يعرف سرّ الخواجة أصلًا.';
      else if (no === c.noOf.mahmoud) miss = 'الاسم والتاريخ صح، بس الرقم ده مش رقم الملجأ. قارنوه بصندوق الموسيقى.';
      else if (no === c.noOf.fotini) miss = 'الاسم والرقم صح، بس التاريخ ده مش اليوم اللي في التذاكر.';
      break;
    }
    case 'label': {
      const letters = Array.isArray(a.letters) ? a.letters.map((x) => String(x)).slice(0, 12) : [];
      const heir = String(a.heir ?? '');
      const want = labelAnswer(s);
      const yanni = ['ي', 'ن', 'ي'].map((x) => s.note.enc[x]!);
      if (!letters.length || !PEOPLE.some((p) => p.id === heir)) miss = 'اكتبوا الاسم بالحروف واختاروا الوريث.';
      else if (letters.join('') === yanni.join('')) miss = 'ده «يني»، الاسم اللي الناس عرفته. الوصية بتقول «اسمي».';
      else if (letters.join('') !== want.join('')) miss = 'الحروف دي مش بتقول الاسم الحقيقي. كل حرف عربي ليه حرف يوناني واحد في الجدول.';
      else if (heir !== 'maryam') miss = 'الاسم صح. بس الوصية للّي عارف الاسم والحكاية، مش للّي عارف الاسم بس.';
      break;
    }
  }

  if (miss) {
    s.wrong += 1;
    const out: ActionOutcome = { correct: false, note: miss };
    if (s.wrong >= 2) {
      const device = DEVICE[type]!;
      out.lock = { device, label: DEVICE_LABEL[device]!, ms: Math.min(30_000 * (s.wrong - 1), 120_000) };
    }
    return out;
  }

  s.step += 1;
  s.wrong = 0;
  if (s.step === CHAPTERS) s.ending = 'heir';
  return { correct: true, chapterCompleted: true, pager: PAGER[s.step - 1] };
}

const PAGER: string[][] = [
  ['ستافروس: «أنا مش هستنى. المركب يوم الخميس، والسمسار جاي بكرة الصبح يتمّن المحل.»'],
  ['المعلّم محمود: «الخواجة كان بيقفل الدكان يوم في السنة ويطلع لوحده. عمره ما قال رايح فين.»'],
  ['فوتيني: «كان بيدندن نفس اللحن ده وهو بيقطّر. لحن صغير، أربع نغمات، ويعيدهم.»'],
  ['الأستاذ فهمي: «وصلني أربع طلبات وراثة. شلت الأسامي وحطّيت أرقام، علشان الحكم يبقى على الكلام مش على الناس. الخواجة كان بيعلّم ناس قليلة تكتب بالليمون.»'],
  ['مريم: «هو كان عايز اسمه الحقيقي يتكتب على إزازة نسمة البحر اللي هتتحط على قبره. بحروفه هو.»'],
  [],
];

const PROGRESS: { label: string; hints: string[] }[] = [
  { label: '١: الورقة', hints: ['الورقة عربي، بس كل حرف عربي اتكتب بحرف يوناني.', 'استخدموا الجدول: لكل حرف يوناني حرف عربي واحد. ابدأوا بالكلمات القصيرة.', 'الجملة فيها إزازتين. واحدة «مش فيها» وواحدة «فيها».'] },
  { label: '٢: التركيبة', hints: ['الكارت مكتوب للصيف، والدفعة اتعملت في نوفمبر.', 'في الشتا: العنبر ضعف، والليمون النص. اجمعوا الأجزاء الجديدة.', 'اقسموا عدد نقط الفلاكون على مجموع الأجزاء، واضربوا كل جزء في الناتج.'] },
  { label: '٣: التذاكر', hints: ['كل تذكرة مخرومة في يوم وشهر ومحطة.', 'فيه يوم وشهر بيتكرروا في سنين مختلفة.', 'التذاكر اللي في اليوم ده كلها رايحة نفس المحطة.'] },
  { label: '٤: صندوق الموسيقى', hints: ['كل سنّة في المشط عليها رقم من ١ لـ ٨.', 'الدبابيس المعووجة مابتضربش. اللحن بيتعاد مرتين.', 'ابدأوا القراية من العلامة، مش من أول الأسطوانة.'] },
  { label: '٥: الطلبات', hints: ['سخّنوا كل جواب باللمبة: فيه كلام مكتوب بالليمون.', 'قارنوا الاسم والتاريخ والرقم باللي لقيتوه في التذاكر وصندوق الموسيقى.', 'جواب واحد بس التلات حاجات فيه صح.'] },
  { label: '٦: اللوحة', hints: ['الاسم الحقيقي في دفتر الملجأ.', 'اكتبوه بالجدول: كل حرف عربي بحرفه اليوناني. «ى» زي «ي».', 'الوريث هو صاحب الطلب اللي كان صح.'] },
];

function answers(s: TeamState) {
  const { station, day, month } = s.tickets.answer;
  return [
    `إزازة ${s.note.answer}`,
    FORMULA.map((name, i) => `${name} ${s.formula.answer[i]}`).join('، '),
    `محطة ${STATIONS[station]}، يوم ${day} ${MONTHS[month - 1]}`,
    s.musicbox.answer,
    `الطلب رقم ${s.claims.answer}`,
    `الاسم من أوله: ${labelAnswer(s).join(' ، ')} (ي ح ي ى)، والوريث مريم`,
  ].map((text, i) => ({ stepId: `c${i}`, label: PROGRESS[i]!.label, text }));
}

export const perfumersWill: ScenarioServer<TeamState> = {
  answers,
  id: 'perfumers-will',
  openingPager: ['الأستاذ فهمي رزق، المحامي: الخواجة يني مات امبارح. الوصية في المحل ومحدش لاقيها، وقريبه ستافروس جاي من أثينا وعايز يبيع.'],
  createTeam,
  view,
  act,
  progress: (s) => (s.step >= CHAPTERS ? { stepId: 'done', label: 'الوصية اتقرت', hints: [] } : { stepId: `c${s.step}`, ...PROGRESS[s.step]! }),
  timeUp(s) {
    if (!s.ending) s.ending = 'late';
  },
  deviceOf: (raw) => {
    const t = raw && typeof raw === 'object' ? String((raw as { type?: unknown }).type) : '';
    return own(DEVICE, t) ? DEVICE[t]! : null;
  },
};

/** For tests: the answers, never sent to a client. */
export const answersOf = (s: TeamState) => ({
  bottle: s.note.answer,
  decoy: s.note.decoy,
  formula: s.formula.answer,
  ticket: s.tickets.answer,
  homeStation: s.tickets.homeStation,
  musicbox: s.musicbox.answer,
  rotations: s.musicbox.rotations,
  claim: s.claims.answer,
  claimOf: s.claims.noOf,
  label: labelAnswer(s),
});
