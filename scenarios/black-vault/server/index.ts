// SERVER ONLY. Answers live here; the web app must never import this folder.
import type { ActionOutcome, ScenarioServer } from '@bv/engine';
import type { BlackVaultView, BookColor, BookPage, ShelfBook, Step, Strip } from '../shared.ts';
import { BOOK_TITLE, CIPHERS, COLLATIONS, JOURNAL_1, PAGES, SHIFTS, WORDS } from './content.ts';
import { actChapter2, createChapter2, viewChapter2, type Chapter2State } from './chapter2.ts';
import { actChapter3, createChapter3, viewChapter3, type Chapter3State } from './chapter3.ts';
import { actChapter4, createChapter4, lamps, viewChapter4, type Chapter4State } from './chapter4.ts';
import { COMPUTER, FAX, actFinale, createFinale, viewFinale, type FinaleState } from './finale.ts';
import { pick, rng, shuffled, type Rng } from './random.ts';

const COLORS: BookColor[] = ['green', 'black', 'brown', 'white', 'olive', 'red'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface TeamState {
  step: Step;
  shift: number;
  plain: string;
  keyWord: string;
  strips: Strip[];
  order: string[];
  shelves: ShelfBook[][];
  targetBook: string;
  foundBook: string | null;
  drawerWord: string;
  pages: BookPage[];
  night: Chapter2State;
  tapes: Chapter3State;
  cellar: Chapter4State;
  finale: FinaleState;
}

export function caesar(text: string, shift: number): string {
  return text.replace(/[A-Z]/g, (c) => ALPHABET[(ALPHABET.indexOf(c) + shift) % 26]!);
}

/** Choose pinhole offsets so that the marked letters, read in order across pages, spell each page's chunk. */
export function punch(text: string, chunk: string, r: Rng): number[] {
  const upper = text.toUpperCase();
  const wanted = chunk.replace(/[^A-Z]/g, '');
  const holes: number[] = [];
  let from = 0;
  for (let i = 0; i < wanted.length; i++) {
    const letter = wanted[i]!;
    // Spread holes down the page: aim near an even share, but never past a position that would strand later letters.
    const aim = Math.max(from, Math.floor((i / wanted.length) * upper.length * 0.8 + r() * 12));
    let at = upper.indexOf(letter, aim);
    if (at === -1 || !fits(upper, wanted.slice(i + 1), at + 1)) at = upper.indexOf(letter, from);
    if (at === -1) throw new Error(`page text cannot hide "${chunk}"`);
    holes.push(at);
    from = at + 1;
  }
  return holes;
}

function fits(text: string, letters: string, from: number): boolean {
  let at = from;
  for (const l of letters) {
    at = text.indexOf(l, at) + 1;
    if (at === 0) return false;
  }
  return true;
}

function buildShelves(color: BookColor, shelfIndex: number, r: Rng): { shelves: ShelfBook[][]; target: string } {
  const others = COLORS.filter((c) => c !== color);
  let n = 0;
  let target = '';
  const shelves = Array.from({ length: 4 }, (_, s) => {
    // Exactly one book of the wanted colour on the right shelf; decoys of that colour sit on the other shelves.
    const colors: BookColor[] = [color, ...Array.from({ length: 8 }, () => pick(others, r))];
    return shuffled(colors, r).map((c) => {
      const id = `b${++n}${Math.floor(r() * 1e6).toString(36)}`;
      if (s === shelfIndex && c === color) target = id;
      return { id, color: c, height: 70 + Math.floor(r() * 24), width: 7 + Math.floor(r() * 5) };
    });
  });
  return { shelves, target };
}

function createTeam({ teamIndex, seed }: { teamIndex: number; seed: number }): TeamState {
  // Pools are shuffled once per room, then indexed by team, so no two teams in a room share an answer.
  const room = rng(seed);
  const shift = shuffled(SHIFTS, room)[teamIndex % SHIFTS.length]!;
  const cipher = shuffled(CIPHERS, room)[teamIndex % CIPHERS.length]!;
  const collation = shuffled(COLLATIONS, room)[teamIndex % COLLATIONS.length]!;
  const drawerWord = shuffled(WORDS, room)[teamIndex % WORDS.length]!;

  const night = createChapter2(teamIndex, seed);
  const tapes = createChapter3(teamIndex, seed, night.fast);
  const finale = createFinale(teamIndex, seed, { drawerWord, fast: night.fast, account: tapes.number, tapeDay: tapes.day });
  const r = rng(seed + (teamIndex + 1) * 7919);
  const glyphs = `${collation.color.toUpperCase().padEnd(5, ' ')}·S${collation.shelf}`.replace(/ /g, '·').slice(0, 8);
  const ids = shuffled(['k', 'm', 'p', 'r', 't', 'v', 'x', 'z'], r);
  const ordered: Strip[] = [...glyphs].map((glyph, i) => ({ id: ids[i]!, mark: i, glyph }));
  let strips = shuffled(ordered, r);
  if (strips.every((s, i) => s.mark === i)) strips = [...strips].reverse();

  const { shelves, target } = buildShelves(collation.color, collation.shelf - 1, r);
  const chunks = ['WHOSENT', 'YOUOPENWITH', drawerWord];
  const pages = PAGES.map((text, i) => ({ text, holes: punch(text, chunks[i]!, r) }));

  return {
    step: 'cipher',
    shift,
    plain: cipher.text,
    keyWord: cipher.word,
    strips,
    order: ordered.map((s) => s.id),
    shelves,
    targetBook: target,
    foundBook: null,
    drawerWord,
    pages,
    night,
    tapes,
    cellar: createChapter4(teamIndex, seed),
    finale,
  };
}

const ORDER: Step[] = ['cipher', 'collate', 'shelf', 'drawer', 'tags', 'alarm', 't9', 'tap', 'timeline', 'cassette', 'splice', 'deck', 'number', 'pages', 'door', 'power', 'login', 'ledger', 'trace', 'board', 'vault', 'choice', 'done'];

/** Which module handles the actions of each later chapter. */
const CHAPTER3 = ['cassette', 'splice', 'deck', 'number'];
const CHAPTER4 = ['pickup', 'door', 'power'];
const FINALE = ['login', 'flag', 'kill', 'obey', 'board', 'vault', 'send'];
const reached = (s: TeamState, step: Step) => ORDER.indexOf(s.step) >= ORDER.indexOf(step);

function view(s: TeamState): BlackVaultView {
  return {
    step: s.step,
    cipher: {
      card: caesar(s.plain, s.shift),
      scratch: { outer: 'A', inner: ALPHABET[s.shift]! },
      solved: reached(s, 'collate'),
    },
    collate: reached(s, 'collate')
      ? {
          strips: reached(s, 'shelf') ? s.order.map((id) => s.strips.find((x) => x.id === id)!) : s.strips,
          solved: reached(s, 'shelf'),
        }
      : null,
    shelf: reached(s, 'shelf') ? { shelves: s.shelves, foundId: s.foundBook } : null,
    book: s.foundBook ? { title: BOOK_TITLE, pages: s.pages } : null,
    drawer: reached(s, 'tags') ? { journal: JOURNAL_1 } : null,
    ...viewChapter2(s.night, (step) => reached(s, step)),
    ...viewChapter3(s.tapes, (step) => reached(s, step)),
    ...viewChapter4(s.cellar, (step) => reached(s, step)),
    ...viewFinale(s.finale, (step) => reached(s, step)),
  };
}

const word = (v: unknown) => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 20) : '');
const wrong = (note: string): ActionOutcome => ({ correct: false, note });
const stale: ActionOutcome = { correct: false, note: 'مفيش حاجة بتحصل.' };

function act(s: TeamState, raw: unknown): ActionOutcome {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  switch (a.type) {
    case 'cipher':
      if (s.step !== 'cipher') return stale;
      if (word(a.word) !== s.keyWord) return wrong('مش دي الكلمة. راجعوا لفّة العجلة.');
      s.step = 'collate';
      return { correct: true, note: 'الرسالة بتشاور على الكتاب المفكوك اللي على المكبس.' };

    case 'collate': {
      if (s.step !== 'collate') return stale;
      const order = Array.isArray(a.order) ? a.order : [];
      if (order.length !== s.order.length || !s.order.every((id, i) => order[i] === id)) {
        return wrong('الكراريس مش مظبوطة. العلامات لازم تعمل سلّمة.');
      }
      s.step = 'shelf';
      return { correct: true, note: 'السلّمة اتظبطت، وظهرت كتابة على الضهر.' };
    }

    case 'pickBook':
      if (s.step !== 'shelf' && s.step !== 'drawer') return stale;
      if (a.bookId === s.foundBook) return { correct: true };
      if (a.bookId !== s.targetBook) return wrong('كتاب عادي. مفيش فيه حاجة.');
      s.foundBook = s.targetBook;
      s.step = 'drawer';
      return { correct: true, note: 'الكتاب ده ورقه متخرّم.' };

    case 'unlock':
      if (s.step !== 'drawer') return stale;
      if (word(a.word) !== s.drawerWord) return wrong('القفل ما اتحركش.');
      s.step = 'tags';
      return {
        correct: true,
        note: 'تِك. الدرج اتفتح.',
        chapterCompleted: true,
        pager: ['الأرشيف: لقيتوا إيه؟ بلّغوا فورًا.'],
      };

    default:
      if (CHAPTER3.includes(String(a.type))) return actChapter3(s, a);
      if (CHAPTER4.includes(String(a.type))) return actChapter4(s, a);
      if (FINALE.includes(String(a.type))) return actFinale(s, a);
      return actChapter2(s, a);
  }
}

const PROGRESS: Record<Step, { label: string; hints: string[] }> = {
  cipher: {
    label: 'الفصل 1: كارت الشفرة',
    hints: [
      'العجلة اللي على الترابيزة هي مفتاح الكارت.',
      'دوّروا على خربوشتين على العجلة: حرف برّه وحرف جوّه. لازم يبقوا قصاد بعض.',
      'بعد ما تظبطوا العجلة: دوّروا على حرف الكارت في الدايرة الجوّانية، واقروا اللي فوقه. المطلوب آخر كلمة.',
    ],
  },
  collate: {
    label: 'الفصل 1: ترتيب الكراريس',
    hints: [
      'بصّوا على العلامات السودا على ضهر كل كرّاسة.',
      'الترتيب الصح بيخلّي العلامات تعمل سلّمة مايلة من فوق لتحت.',
      'أعلى كرّاسة علامتها في أقصى الشمال، وكل واحدة تحتها علامتها أبعد خطوة لليمين.',
    ],
  },
  shelf: {
    label: 'الفصل 1: البحث في الرف',
    hints: [
      'الكتابة اللي ظهرت على ضهر الكراريس بتوصف كتاب.',
      'أول كلمة لون الكتاب، و S وبعدها رقم يعني رقم الرف.',
      'عدّوا الرفوف من فوق: الرف الأول هو اللي فوق خالص.',
    ],
  },
  drawer: {
    label: 'الفصل 1: الكتاب المتخرّم والدرج',
    hints: [
      'قرّبوا ورق الكتاب من اللمبة.',
      'اقروا الحروف اللي تحتها خرم بالترتيب، صفحة ورا صفحة.',
      'آخر 5 حروف متخرّمة هي كلمة قفل الدرج.',
    ],
  },
  tags: {
    label: 'الفصل 2: صاحب كل موبايل',
    hints: [
      'كل موبايل عليه أثر من شغل صاحبه.',
      'صفحة المذكرات الجديدة بتوصف عادة كل واحد. وصّلوا العادة بالأثر.',
      'اقروا كل عادة واسألوا: لو إيد صاحبها كده، هتسيب إيه على الموبايل؟ كل عادة بتسيب أثر واحد بس.',
    ],
  },
  alarm: {
    label: 'الفصل 2: موبايل الساعاتي',
    hints: [
      'الورقة بتقول: الوقت اللي وقفت فيه. إيه اللي وقف؟',
      'المنبهات للتمويه. اقروا العقارب اللي على ساعة الجيب المكسورة.',
      'العقرب القصير للساعة والطويل للدقايق. اكتبوهم 4 أرقام، مثلًا 3:05 تبقى 0305.',
    ],
  },
  t9: {
    label: 'الفصل 2: موبايل الكيميائي',
    hints: [
      'الأرقام اللي في المسودة ضغطات على الزراير، مش رقم تليفون.',
      'كل مجموعة حرف: الزرار 2 مرة واحدة A، مرتين B، تلاتة C.',
      'اضغطوا كل مجموعة على الكيبورد زي ما هي، واستنوا ثانية بين الحرف والتاني.',
    ],
  },
  tap: {
    label: 'الفصل 2: موبايل الصامت',
    hints: [
      'الصامت ما بيكتبش. بيرنّ. عدّوا الرنّات.',
      'اقلبوا الموبايل وافتحوا غطا البطارية.',
      'كل رقمين حرف: الأول رقم الصف في المربع، والتاني رقم العمود.',
    ],
  },
  timeline: {
    label: 'الفصل 2: ترتيب ليلة المخزن',
    hints: [
      'مش كل ساعات الموبايلات مظبوطة. اقروا الرسايل كويس.',
      'موبايل الساعاتي مقدّم، وموبايل الكيميائي لسه صيفي (زيادة ساعة).',
      'اطرحوا الفرق من رسايل الاتنين دول بس، وبعدين رتّبوا.',
    ],
  },
  cassette: {
    label: 'الفصل 3: أنهي شريط',
    hints: [
      'كارت الفهرسة بيوصف الشريط: تاريخ ووش وعلامة.',
      'رقم الدقايق موجود في رسالة الساعاتي في ليلة المخزن. ارجعوا بيه أيام من ٢ نوفمبر (أكتوبر ٣١ يوم).',
      'العلامة: شوفوا الكارت بيوصف مين، وبعدين علامته من على غطا الصندوق.',
    ],
  },
  splice: {
    label: 'الفصل 3: لحم الشريط',
    hints: [
      'كل حتة ليها بداية ونهاية على ارتفاع معين.',
      'نهاية كل حتة لازم تبقى على نفس ارتفاع بداية اللي بعدها.',
      'دوّروا على الحتة اللي بدايتها مش نهاية أي حتة تانية. دي الأولى.',
    ],
  },
  deck: {
    label: 'الفصل 3: تنضيف الصوت',
    hints: [
      'لو شاشة الشريط NO SIGNAL، غيّروا الاتجاه.',
      'حرّكوا SPEED لحد ما رقم الشريط يبقى 440 زي الشوكة الرنانة (أو أقرب حاجة).',
      'بعدها حرّكوا TONE لحد ما مقياس الوشّ ينزل للصفر.',
    ],
  },
  number: {
    label: 'الفصل 3: الرقم اللي اتطلب',
    hints: [
      'كل زرار في التليفون بيطلّع ترددين مع بعض.',
      'في الجدول: الرقم الصغير هو الصف، والرقم الكبير هو العمود.',
      'اقروا النغمات من الشمال لليمين، كل نغمة رقم.',
    ],
  },
  pages: {
    label: 'الفصل 4: ورق البدروم',
    hints: [
      'اتمشّوا في الممرات. فيه تلات ورقات مرمية.',
      'الورق في آخر الممرات المقفولة غالبًا. ما تسيبوش حتة.',
      'امشوا ولزقين في الحيطة اللي على يمينكم، هتلفّوا المتاهة كلها.',
    ],
  },
  door: {
    label: 'الفصل 4: الباب الحديد',
    hints: [
      'الورق بيقول أنهي علامة وبأنهي ترتيب.',
      'على الحيطان علامات طباشير: شكل وجنبه شَرْطات. عدّوا الشَرْطات.',
      'رتّبوا العدد حسب الورقة الأولى ثم التانية ثم التالتة.',
    ],
  },
  power: {
    label: 'الفصل 4: لوحة الكهربا',
    hints: [
      'كل مفتاح بيقلب لمبته واللمبتين اللي جنبها.',
      'ابدأوا من الشمال: ظبّطوا كل لمبة بالمفتاح اللي على يمينها.',
      'لو آخر لمبة فضلت مطفية، غيّروا أول مفتاح وعيدوا من الأول.',
    ],
  },
  login: {
    label: 'الفصل 5: كلمة سر الجهاز',
    hints: [
      'الورقة اللي على الشاشة بتجمع حاجتين من فصول فاتت.',
      'الأولى كلمة قفل الدرج في المحل، والتانية الدقايق اللي موبايل الساعاتي كان مقدّمها (مش ساعة الجيب).',
      'اكتبوا الكلمة ووراها الرقم من خانتين من غير مسافة، زي ABCDE07.',
    ],
  },
  ledger: {
    label: 'الفصل 5: دفتر الحوالات',
    hints: [
      'الكلام اللي من الشريط بيقول الفلوس وصلت إمتى.',
      'القائد قال «وصل» وهو لسه على الخط مع منصور.',
      'دوّروا في عمود TO على رقم الحساب، واختاروا السطر اللي تاريخه نفس تاريخ الشريط.',
    ],
  },
  trace: {
    label: 'الفصل 5: قطع جلسة القائد',
    hints: [
      'الورقة اللي على الشاشة بتقول إن الأسامي بتكدب. قارنوا الأرقام.',
      'كل تحويلة 3 أرقام. دوّروا على أي واحدة منهم موجودة جوه رقم الحساب.',
      'تحويلة واحدة بس أرقامها موجودة جوه رقم الحساب. اقطعوا الجلسة دي.',
    ],
  },
  board: {
    label: 'الفصل 6: لوحة التحقيق',
    hints: [
      'كل اتهام محتاج دليل واحد بس.',
      'خلّوا بالكم من التواريخ ورقم الحساب في الكروت المتشابهة.',
      'كل اتهام بيتكلم عن حاجة واحدة: مقابلة، فلوس، ميعاد، معرفة. الكارت الصح بيتكلم عن نفس الحاجة، وأرقامه بتطابق شريطكم أو حسابكم بالظبط. الكروت الشبه بتغلط في رقم.',
    ],
  },
  vault: {
    label: 'الفصل 7: كود الخزنة',
    hints: [
      'الكود ست أرقام من تلات حاجات انتوا عارفينها.',
      'يوم الكاسيت، ثم الدقايق اللي موبايل الساعاتي كان مقدّمها (مش ساعة الجيب)، ثم آخر رقمين من الحساب.',
      'كل واحدة خانتين: لو رقم من خانة واحدة حطّوا صفر قبله.',
    ],
  },
  choice: {
    label: 'الفصل 7: القرار',
    hints: ['فكّروا: مين اللي كان بيطلب منكم تبعتوا كل حاجة ليه هو؟'],
  },
  done: { label: 'خلّصوا القضية', hints: [] },
};

const OWNER_NAME = { watchmaker: 'الساعاتي', chemist: 'الكيميائي', silent: 'الصامت', bookbinder: 'الورّاق' } as const;
const SHAPE_NAME = { triangle: 'المثلث', square: 'المربع', circle: 'الدايرة', cross: 'الصليب' } as const;
const COLOR_NAME: Record<BookColor, string> = { green: 'أخضر', black: 'أسود', brown: 'بني', white: 'أبيض', olive: 'زيتي', red: 'أحمر' };

/** Cellar and finale state is missing from rooms saved before those chapters existed. */
function answers(s: TeamState) {
  const { night, tapes, cellar, finale } = s;
  if (!night || !tapes || !cellar || !finale) return [];
  const shelf = s.shelves.findIndex((books) => books.some((b) => b.id === s.targetBook));
  const target = s.shelves[shelf]!.find((b) => b.id === s.targetBook)!;
  const cassette = tapes.cassettes.find((c) => c.id === tapes.target)!;
  const fromLeft = (ids: string[], shown: { id: string }[]) => ids.map((id) => shown.findIndex((x) => x.id === id) + 1).join(' ← ');
  const presses = Array.from({ length: 64 }, (_, k) => cellar.switches.map((_, i) => !!(k & (1 << i))))
    .filter((p) => lamps(cellar.switches.map((v, i) => v !== p[i])).every(Boolean))
    .map((p) => p.flatMap((on, i) => (on ? [i + 1] : [])))
    .sort((a, b) => a.length - b.length)[0]!;
  const session = finale.sessions.find((x) => x.pid === finale.mole)!;
  const evidence = (id: string) => finale.evidence.find((e) => e.id === id)!;
  const text: Record<Exclude<Step, 'done'>, string> = {
    cipher: s.keyWord,
    collate: `من فوق لتحت، بترتيب مكانهم الأول: ${fromLeft(s.order, s.strips)}`,
    shelf: `الرف ${shelf + 1} من فوق، الكتاب ال${COLOR_NAME[target.color]}`,
    drawer: s.drawerWord,
    tags: night.owners.map((o, i) => `موبايل ${i + 1}: ${OWNER_NAME[o]}`).join('، '),
    alarm: night.pin,
    t9: night.t9Word,
    tap: night.tapWord,
    timeline: night.order.map((id) => night.cards.find((c) => c.id === id)!).map((c) => `${OWNER_NAME[c.from]} ${c.time}`).join(' ← '),
    cassette: `شريط ${cassette.date}، وش ${cassette.side}، علامة ${SHAPE_NAME[cassette.shape]}`,
    splice: `رقم القطعة من الشمال زي ما ظهرت أول مرة: ${fromLeft(tapes.order, tapes.pieces)}`,
    deck: `SPEED ${tapes.speed.toFixed(2)}، TONE ${tapes.hiss}، الاتجاه ${tapes.reversed ? 'معكوس' : 'عادي'}`,
    number: tapes.number,
    pages: 'لمّوا التلات ورقات من البدروم (مفيش إجابة تتكتب)',
    door: cellar.code,
    power: `دوسوا المفاتيح ${presses.join('، ')} (العدّ من الشمال)`,
    login: finale.password,
    ledger: finale.reference,
    trace: `اقطعوا الجلسة ${finale.mole} (${session.user}، تحويلة ${session.ext})`,
    board: finale.claims.map((c) => `«${c.text}» ← ${evidence(finale.links[c.id]!).text}`).join(' | '),
    vault: finale.code,
    choice: 'ابعتوا الفاكس لمدير الأرشيف، مش للقائد',
  };
  return ORDER.flatMap((step) => (step === 'done' ? [] : [{ stepId: step, label: PROGRESS[step].label, text: text[step] }]));
}

export const blackVault: ScenarioServer<TeamState> = {
  answers,
  id: 'black-vault',
  openingPager: ['الأرشيف: ابدأوا بالمحل. الورّاق كان بيخبّي كل حاجة جوه الكتب.'],
  createTeam,
  view,
  act,
  progress: (s) => ({ stepId: s.step, ...PROGRESS[s.step] }),
  deviceOf(raw) {
    const type = raw && typeof raw === 'object' ? (raw as Record<string, unknown>).type : null;
    if (type === 'login' || type === 'flag' || type === 'kill' || type === 'obey') return COMPUTER.device;
    if (type === 'send') return FAX.device;
    return null;
  },
  timeUp(s) {
    s.finale.sentTo = 'late';
    s.step = 'done';
  },
};
