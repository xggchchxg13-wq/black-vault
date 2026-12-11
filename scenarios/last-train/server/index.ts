// SERVER ONLY. Answers live here; the web app must never import this folder.
// Story and answer key: design/last-train/story.md
import type { ActionOutcome, ScenarioServer } from '@bv/engine';
import type { Evidence, Reveal, TrainView } from '../shared.ts';

export interface TeamState {
  /** 0-based stage; 12 = solved. */
  step: number;
  /** Stage 3: contradictions pinned so far. */
  pins: string[];
  ending: 'solved' | 'late' | null;
}

export const STAGES = 12;

/** Minutes since 21:00 on the night of the case (the scene's timeline unit). */
export const m = (h: number, mm: number) => ((h < 21 ? h + 24 : h) - 21) * 60 + mm;

/** Arabic digits to Latin, drop spaces and punctuation, fold alef, yaa and taa marbuta forms. */
export const norm = (v: unknown) =>
  String(typeof v === 'string' ? v : '')
    .slice(0, 80)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\s‏‎:.,\-/·_]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);

// ---------- evidence, sent only for the stage reached ----------
const BOTTLE = {
  label: ['صيدلية الإسعاف · القاهرة', 'لانوكسين ٠٫٢٥ مجم', '٤٠ قرص', 'الاسم: فؤاد الشريف', 'اتصرف: ٢ مارس ١٩٩٨', 'قرص واحد كل يوم الصبح. د. سلوى حمدي'],
  left: 12,
};
const KEYS = {
  // As the wax holds it: read from the tip back, the reverse of the key.
  impression: [2, 4, 1, 3],
  keys: [
    { no: '١', label: 'كابينة الكمساري', cuts: [1, 3, 2, 4] },
    { no: '٢', label: 'شنطة د. سلوى', cuts: [4, 4, 1, 2] },
    { no: '٣', label: 'في جيب الجثة، عليه «مكتب الشركة»', cuts: [2, 4, 1, 3] },
    { no: '٤', label: 'عربية فؤاد', cuts: [1, 2, 3, 4] },
    { no: '٥', label: 'باب الحمّام', cuts: [3, 3, 2, 1] },
    { no: '٦', label: 'دولاب البطاطين', cuts: [2, 1, 4, 3] },
    { no: '٧', label: 'مفتاح خدمة، عربة ٢ (سلسلة الكمساري)', cuts: [3, 1, 4, 2] },
    { no: '٨', label: 'شنطة حسام', cuts: [4, 2, 1, 3] },
  ],
};
const MED = [
  { id: 'age', field: 'السن', file: '٥٢ سنة', body: 'حوالي ٥٠ سنة' },
  { id: 'height', field: 'الطول', file: '١٧٢ سم', body: '١٧١ سم' },
  { id: 'hair', field: 'الشعر', file: 'رمادي، خفيف من قدّام', body: 'رمادي، خفيف من قدّام' },
  { id: 'moustache', field: 'الشنب', file: 'أيوه', body: 'أيوه' },
  { id: 'eyes', field: 'النضارة', file: 'نظر +٢', body: 'نضارة +٢ على الرف جنبه' },
  { id: 'scar', field: 'العمليات', file: 'استئصال الزايدة، مستشفى السلام ١٩٩١', body: 'مفيش أي أثر جراحة في البطن' },
  { id: 'shoe', field: 'مقاس الجزمة', file: '٤٤', body: 'الرجل مقاس ٤٢ (الجزمة اللي جنب السرير ٤٤)' },
  { id: 'hand', field: 'الإيد اللي بيكتب بيها', file: 'اليمين، بيمضي الشيكات قدّامي', body: 'حبر وكالو على صباع الوسطى الشمال، والساعة في الإيد اليمين' },
  { id: 'heart', field: 'القلب', file: 'ضعف في العضلة، على لانوكسين', body: 'القلب وقف (حسب كلام الدكتورة الساعة ٥:١٠)' },
  { id: 'ring', field: 'الدبلة', file: 'دهب، الإيد الشمال', body: 'دبلة دهب في الإيد الشمال' },
];
const FILM = {
  tattoo: '٣٢٤',
  frames: [
    { no: 1, caption: 'عربية الأكل ١٠:١٥ · الترابيزة اللي في الطرف' },
    { no: 2, caption: 'الشريف بيطلب شاي' },
    { no: 3, caption: 'المحاسب بيكتب أرقام في دفتر أسود · كمّه متني', tattoo: true },
    { no: 4, caption: 'الشريف بيشاور بإيده' },
    { no: 5, caption: 'المحاسب قام واقف' },
    { no: 6, caption: 'الترابيزة فاضية ١٠:٥٥' },
  ],
};
const RECORDS = [
  { no: '٦١٠٤٧', name: 'صبري نور الدين', branch: 'القوات البحرية', unit: '٤٢٣', cls: 'دفعة ١٩٦٥', mark: 'وشم مرساة على الساعد اليمين' },
  { no: '٥٥١٨٢', name: 'رشدي عزمي عبد الله', branch: 'القوات البحرية', unit: '٣٢٤', cls: 'دفعة ١٩٦٨', mark: 'وشم مرساة على الساعد الشمال' },
  { no: '٨٨٢٣٠', name: 'حسام الدين فتحي', branch: 'القوات البحرية', unit: '٣٢٤', cls: 'دفعة ١٩٩٢', mark: 'مفيش' },
  { no: '٥٢٩٩٠', name: 'فؤاد الشريف', branch: 'المدفعية', unit: '١١٧', cls: 'دفعة ١٩٦٧', mark: 'جرح قديم في الحاجب' },
  { no: '٥٤٣٧١', name: 'مجدي سليمان', branch: 'القوات البحرية', unit: '٣٤٢', cls: 'دفعة ١٩٦٨', mark: 'وشم مرساة على الساعد الشمال' },
  { no: '٤٩٨١٥', name: 'عبد الرحيم حسن', branch: 'المشاة', unit: '٣٢٤', cls: 'دفعة ١٩٦٦', mark: 'وشم نسر على الكتف' },
];
// KM468 0345 FIRST FERRY
const MORSE = '-.- -- ....- -.... ---.. / ----- ...-- ....- ..... / ..-. .. .-. ... - / ..-. . .-. .-. -.--';
const ROADS = {
  start: 'كيلو ٤٦٨',
  leave: '3:45',
  speed: 80,
  // Shortest way to each port at 80 km/h from 3:45: القصير 360 km → 8:15, سفاجا 290 → 7:22,
  // الغردقة 350 → 8:07, مرسى علم 500 → 10:00. First ferry he can make: سفاجا 7:30.
  roads: [
    { a: 'كيلو ٤٦٨', b: 'قنا', km: 130 },
    { a: 'قنا', b: 'سفاجا', km: 160 },
    { a: 'سفاجا', b: 'الغردقة', km: 60 },
    { a: 'قنا', b: 'قفط', km: 40 },
    { a: 'قفط', b: 'بير عمبر', km: 90 },
    { a: 'بير عمبر', b: 'القصير', km: 100 },
    { a: 'بير عمبر', b: 'سفاجا', km: 110 },
    { a: 'القصير', b: 'مرسى علم', km: 140 },
  ],
  ferries: [
    { from: 'سفاجا', to: 'جدة', at: '7:00' },
    { from: 'سفاجا', to: 'ضبا (السعودية)', at: '7:30' },
    { from: 'الغردقة', to: 'ضبا (السعودية)', at: '7:45' },
    { from: 'القصير', to: 'ضبا (السعودية)', at: '8:00' },
    { from: 'الغردقة', to: 'شرم الشيخ', at: '8:30' },
    { from: 'مرسى علم', to: 'جدة', at: '9:30' },
    { from: 'سفاجا', to: 'ضبا (السعودية)', at: '11:00' },
  ],
};
// كمساري · بنت · قطار · عنب · نيل · صعيد · لمبة · مستشفى  →  كتاب ليلى
const CROSSWORD = [
  { clue: 'بيخرم التذاكر في القطر', len: 6, mark: 1 },
  { clue: 'عكس الولد', len: 3, mark: 3 },
  { clue: 'بيمشي على قضبان', len: 4, mark: 3 },
  { clue: 'فاكهة بتتعمل زبيب', len: 3, mark: 3 },
  { clue: 'أطول نهر في أفريقيا', len: 3, mark: 3 },
  { clue: 'جنوب مصر', len: 4, mark: 3 },
  { clue: 'بتنوّر الأوضة', len: 4, mark: 1 },
  { clue: 'مكان الدكاترة والعيانين', len: 6, mark: 6 },
];

function evidence(s: TeamState): Evidence {
  switch (s.step) {
    case 0: return { bottle: BOTTLE };
    case 1: return { keys: KEYS };
    case 2: return { pinned: [...(s.pins ?? [])] };
    case 4: return { med: MED };
    case 5: return { film: FILM };
    case 6: return { records: RECORDS };
    case 8: return { morse: MORSE };
    case 9: return { roads: ROADS };
    case 10: return { crossword: CROSSWORD };
    default: return {};
  }
}

// ---------- reveals ----------
const REVEALS: Reveal[] = [
  { title: '١٨ قرص ناقصين', text: 'فؤاد بياخد قرص لانوكسين كل يوم الصبح: من ٢ مارس لحد ١١ مارس عشر أقراص، يعني المفروض يفضل ٣٠. فاضل ١٢. ١٨ قرص راحوا فين؟ كوباية الشاي اللي جنب السرير في قعرها بودرة بيضا. ده مش قلب تعبان. ده سم.' },
  { title: 'الباب اتقفل من برّه', text: 'الشمع بيمسك صورة المفتاح بالمقلوب، والمفتاح اللي بيطابقه هو مفتاح الخدمة رقم ٧، من سلسلة صبري الكمساري. يعني الكابينة ماتقفلتش بالترباس من جوه زي ما صبري قال. صبري قفلها من برّه بمفتاحه.' },
  { title: 'تلات أكاذيب', text: 'سلوى ماكانتش نايمة الساعة ١:٠٥: كانت بتخبط على كابينة ٤ بدوا فؤاد بتاع الليل. فوقية ماكانتش نايمة الساعة ٢:٤٠: كانت في الممر. وصبري ماكانش في كابينته الساعة ٣:٤٢: كان عند الباب الورّاني. لما واجهناهم، سلوى قالت إن فؤاد فتح لها فتحة صغيرة وقال «أخدته يا دكتورة»، وإنها شافت جوه معطف رمادي متعلّق، مش بتاعه. وفوقية قالت إن الكمساري قال لها: «انتي ماشفتيش حاجة يا حاجة».' },
  { title: '٣:٣١', text: 'ساعة فوقية متأخرة ١١ دقيقة. صوت المفتاح في باب كابينة ٤ كان ٣:٣١ بالظبط، قبل الوقفة بـ ١١ دقيقة: صبري قفل على الجثة وراح على الباب الورّاني. وفوقية قالت حاجة تانية: الساعة ٢:٤٠ شافت «الأستاذ رشدي» بمعطفه الرمادي خارج من كابينة ٢ وفي إيده شنطته. بس ماشافتش وشّه.' },
  { title: 'اللي في السرير مش فؤاد', text: 'فؤاد عامل عملية زايدة، والجثة مفيهاش أثر. فؤاد مقاسه ٤٤، والجثة ٤٢. فؤاد بيمضي باليمين، والجثة صباعها الشمال عليه حبر. اللي نايم في بيجامة فؤاد، بدبلته ومحفظته ونضارته، راجل تاني شبهه.' },
  { title: 'المرساة', text: 'في الصورة التالتة، المحاسب اللي كان قاعد مع فؤاد في عربية الأكل شمّر كمّه وهو بيكتب بإيده الشمال: وشم مرساة، وتحتها ٣٢٤. نفس الوشم اللي على دراع الجثة.' },
  { title: 'رشدي عزمي', text: 'مرساة على الدراع الشمال، الوحدة ٣٢٤: الرقم العسكري ٥٥١٨٢، رشدي عزمي عبد الله. المحاسب ما هربش. المحاسب هو اللي مات. واللي نزل من القطر الساعة ٣:٤٢ بمعطف رشدي... هو فؤاد الشريف.' },
  { title: 'كيلو ٤٦٨', text: 'القطر وقف عند العمود الأبيض ٤٦٨ في وسط الغيط، والإشارة خضرا: حد شدّ فرملة الطوارئ. صبري قال للسواق إن راكب شدّها بالغلط. وليلى صحيت على الفرملة وشافت معطف أبوها الرمادي نازل من الباب... وسكتت، علشان افتكرته أبوها.' },
  { title: 'KM468 0345 FIRST FERRY', text: 'فؤاد بعت التلغراف ده من مكتب محطة أسيوط الساعة ٢:١٠، ورشدي بيموت في كابينته. عربية مستنياه عند كيلو ٤٦٨ الساعة ٣:٤٥، وبعدها: أول مركب يلحقها.' },
  { title: 'سفاجا، ٧:٣٠', text: 'بـ ٨٠ كيلو في الساعة من ٣:٤٥: سفاجا ٢٩٠ كيلو، يوصلها ٧:٢٢. مركب جدة ٧:٠٠ فاتته، فيلحق مركب ضبا ٧:٣٠. الغردقة ٨:٠٧، والقصير ٨:١٥، ومرسى علم ١٠:٠٠: كل مراكبهم فاتته. ومعاه باسبور رشدي، اللي مفيش عليه منع سفر.' },
  { title: 'الدفتر في كتاب ليلى', text: 'رشدي حسّ بالخطر في عربية الأكل. الساعة ١١:١٠ دخل كابينة بنته، وخبّى الدفتر الأسود جوه جلدة كتابها، وساب الرسالة في الكلمات المتقاطعة لأي حد يدوّر وراه. فؤاد قلب شنطة رشدي كلها ومالقاش حاجة. الدفتر لسه مع ليلى، وفيه الحسابات الحقيقية لمساكن السد.' },
  { title: 'المكالمة', text: 'شرطة ميناء سفاجا: «الراكب رشدي عزمي عبد الله، مركب ضبا الساعة ٧:٣٠. هنستناه عند السلم.»' },
];

function view(s: TeamState): TrainView {
  const solved = Math.min(s.step, STAGES);
  return {
    step: s.step,
    reveals: REVEALS.slice(0, solved),
    evidence: s.step < STAGES ? evidence(s) : {},
    ending: s.ending,
  };
}

// ---------- checks ----------
/** The three true contradictions and the minutes in which each can be pinned. */
const LIES: Record<string, [number, number]> = {
  salwa: [m(1, 3), m(1, 9)],
  fawkia: [m(2, 37), m(2, 44)],
  sabry: [m(3, 39), m(3, 45)],
};
const PIN_NOTE: Record<string, string> = {
  salwa: 'سلوى قالت إنها نامت من ١١:٣٠. صبري شافها بتخبط على كابينة ٤.',
  fawkia: 'فوقية قالت إنها نامت لحد الصبح. حسام شافها في الممر.',
  sabry: 'صبري قال إنه كان نايم في كابينته. ليلى شافته عند الباب الورّاني.',
};
const MED_ANSWER = ['hand', 'scar', 'shoe'];
const PORTS = new Set(['qusseir', 'safaga', 'hurghada', 'marsa']);
const time730 = (v: unknown) => ['730', '0730'].includes(norm(v));

const wrong = (note: string): ActionOutcome => ({ correct: false, note });
const stale: ActionOutcome = { correct: false, note: 'المرحلة دي اتحلّت خلاص.' };

/** The stage each action answers. */
const STAGE_OF: Record<string, number> = {
  pills: 0, key: 1, pin: 2, watch: 3, med: 4, tattoo: 5, record: 6, km: 7, morse: 8, ferry: 9, crossword: 10, call: 11,
};

function act(s: TeamState, raw: unknown): ActionOutcome {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const stage = STAGE_OF[String(a.type)];
  if (stage === undefined || s.ending) return stale;
  if (stage !== s.step) return stale;
  // Rooms saved before the v2 story have no pin list.
  if (!Array.isArray(s.pins)) s.pins = [];

  let miss: string | null = null;
  switch (a.type) {
    case 'pills': {
      const v = norm(a.value);
      if (v === '28') miss = 'مش كل الناقص اتسرق: فؤاد بياخد قرص كل يوم. احسبوا الأيام.';
      else if (v !== '18') miss = 'العدد مش مظبوط. اقروا التاريخ على العلبة وعدّوا اللي فاضل.';
      break;
    }
    case 'key': {
      const v = norm(a.value);
      if (v === '3') miss = 'ده بيطابق الشمع زي ما هو. بس الشمع بيمسك صورة المفتاح بالمقلوب.';
      else if (v !== '7') miss = 'المفتاح ده مش هيلفّ في الكالون. قارنوا السنان بالبصمة.';
      break;
    }
    case 'pin': {
      const t = num(a.t), subject = String(a.subject);
      const win = LIES[subject];
      if (!win || !(t >= win[0] && t < win[1])) return wrong('الشبح ده متّسق مع باقي الشهادات في اللحظة دي.');
      if (s.pins.includes(subject)) return { correct: true, note: 'التناقض ده متثبّت قبل كده. دوّروا على غيره.' };
      s.pins.push(subject);
      if (s.pins.length < 3) return { correct: true, note: `${PIN_NOTE[subject]} (${'٠١٢٣'[s.pins.length]} من ٣)` };
      break;
    }
    case 'watch':
      if (num(a.mins) !== 3 * 60 + 31) miss = 'ده مش الوقت الحقيقي. قارنوا ساعتها بالساعة الحقيقية لحظة قيام القطر (21:00 = ٩ بالليل).';
      break;
    case 'med': {
      const ids = Array.isArray(a.ids) ? [...new Set(a.ids.filter((x): x is string => typeof x === 'string'))].sort() : [];
      if (ids.length !== 3) miss = 'اختاروا ٣ حاجات بالظبط.';
      else if (ids.join() !== MED_ANSWER.join()) miss = 'مش التلاتة دول. فيه حاجة اخترتوها ممكن تبقى في أي راجل في السن ده.';
      break;
    }
    case 'tattoo': {
      const v = norm(a.value);
      if (v === '423') miss = 'الرقم ده مقلوب. الصورة لسه معكوسة: بصّوا على أرقام حرف الفيلم.';
      else if (v !== '324') miss = 'مش ده الرقم اللي في الوشم.';
      break;
    }
    case 'record': {
      const v = norm(a.value);
      if (v === '61047') miss = 'صبري وشمه على الدراع اليمين، ووحدته ٤٢٣.';
      else if (v === '54371') miss = 'مجدي وحدته ٣٤٢ مش ٣٢٤.';
      else if (v !== '55182') miss = 'السجل ده مش مطابق للوشم: المرساة، والوحدة، والدراع.';
      break;
    }
    case 'km':
      if (norm(a.value) !== '468') miss = 'الرقم ده مش مكان الوقفة. اتأكدوا إنكم على ٣:٤٢ بالظبط.';
      break;
    case 'morse':
      if (norm(a.value) !== 'km4680345firstferry') miss = 'الرسالة مش مظبوطة. الـ / بتفصل بين الكلمات، والمسافة بين الحروف.';
      break;
    case 'ferry': {
      const port = String(a.port);
      if (!PORTS.has(port)) return wrong('اختاروا الميناء.');
      if (port !== 'safaga' || !time730(a.time)) miss = 'مش ده أول مركب يلحقه. احسبوا هيوصل كل ميناء الساعة كام.';
      break;
    }
    case 'crossword':
      if (norm(a.value) !== norm('كتاب ليلى')) miss = 'مش دي الرسالة. حلّوا كل الكلمات واقروا الحروف المتعلّمة بالترتيب.';
      break;
    case 'call': {
      const name = norm(a.name);
      if (/فواد|شريف/.test(name)) return wrong('شرطة الميناء: «مفيش حد بالاسم ده على أي مركب النهارده.» هو مش مسافر باسمه.');
      if (!name.includes('رشدي')) miss = 'شرطة الميناء: «مفيش حد بالاسم ده على أي مركب.»';
      else if (String(a.port) !== 'safaga' || !time730(a.time)) miss = 'شرطة الميناء: «الاسم ده مش على المركب دي.»';
      break;
    }
  }
  if (miss) return wrong(miss);

  s.step++;
  if (s.step === STAGES) s.ending = 'solved';
  return { correct: true, chapterCompleted: true };
}

const PROGRESS: { label: string; hints: string[] }[] = [
  { label: 'المرحلة 1: علبة الدوا', hints: ['اقروا تاريخ الصرف وعدد الأقراص، والجرعة: قرص كل يوم.', 'من ٢ لـ ١١ مارس ١٠ أيام، يعني المفروض يفضل ٣٠. عدّوا اللي في العلبة واطرحوا.'] },
  { label: 'المرحلة 2: بصمة الشمع', hints: ['الشمع بيمسك صورة المفتاح بالمقلوب: أول سنة في المفتاح هي آخر سنة في البصمة.', 'اقلبوا ترتيب البصمة (٢-٤-١-٣ تبقى ٣-١-٤-٢) ودوّروا على المفتاح ده.'] },
  { label: 'المرحلة 3: أشباح الشهادات', hints: ['فيه ٣ تناقضات: نفس الشخص في مكانين في نفس اللحظة حسب شاهدين مختلفين.', 'جرّبوا حوالي ١:٠٥، و٢:٤٠، و٣:٤٢.', 'دوسوا على الشبح اللي في الممر في اللحظة دي، وبعدين «ثبّت التناقض هنا».'] },
  { label: 'المرحلة 4: ساعة الحاجة فوقية', hints: ['القطر قام ٩:٠٠ بالظبط (21:00 على الساعة الكبيرة)، وساعة فوقية كانت ٨:٤٩. الفرق ده ثابت طول الليل.', 'ساعتها متأخرة ١١ دقيقة بس. زوّدوهم على ٣:٢٠.'] },
  { label: 'المرحلة 5: الملف الطبي', hints: ['قارنوا كل سطر في ملف فؤاد بنفس السطر في وصف الجثة.', 'دوّروا على حاجات ماتتغيّرش: عملية قديمة، مقاس الرجل، الإيد اللي بيكتب بيها.'] },
  { label: 'المرحلة 6: النيجاتيف', hints: ['دوسوا «نوّر الترابيزة» علشان الألوان ترجع، و«اقلب الفيلم» لحد ما أرقام الحرف تتقري صح.', 'الوشم في الصورة رقم ٣. لما الفيلم يبقى معدول الرقم بيتقري ٣٢٤.'] },
  { label: 'المرحلة 7: سجلات التجنيد', hints: ['التلات حاجات اللي لازم تتطابق: مرساة، الوحدة ٣٢٤، الدراع الشمال.', 'السجل الوحيد اللي فيه التلاتة: رشدي عزمي. اكتبوا رقمه العسكري.'] },
  { label: 'المرحلة 8: الشباك خريطة', hints: ['اسحبوا الوقت لـ ٣:٤٢ بالظبط، وبصّوا من الشبابيك اللي في النص.', 'جنب القطر فيه عمود أبيض صغير عليه رقم الكيلو.'] },
  { label: 'المرحلة 9: شريط مورس', hints: ['كل مجموعة نقط وشرط حرف. الـ / بتفصل الكلمات.', 'أول كلمة: KM468.'] },
  { label: 'المرحلة 10: الخريطة والمراكب', hints: ['اجمعوا المسافة لكل ميناء، واقسموها على ٨٠ علشان تعرفوا الوقت، وزوّدوه على ٣:٤٥.', 'سفاجا ٢٩٠ كيلو = ٣ ساعات و٣٧ دقيقة، يعني ٧:٢٢. أول مركب بعدها؟'] },
  { label: 'المرحلة 11: الكلمات المتقاطعة', hints: ['حلّوا الكلمات التمانية، وخدوا الحرف اللي عليه دايرة من كل كلمة.', 'الكلمات: كمساري، بنت، قطار، عنب، نيل، صعيد، لمبة، مستشفى.'] },
  { label: 'المرحلة 12: المكالمة', hints: ['فؤاد مش مسافر باسمه. بأنهي باسبور هيركب؟', 'اسم رشدي، ميناء سفاجا، الساعة ٧:٣٠.'] },
];

const ANSWER_KEY = [
  '١٨',
  'المفتاح رقم ٧',
  'ثبّتوا ٣ تناقضات: سلوى ١:٠٥، فوقية ٢:٤٠، صبري ٣:٤٢',
  '٣:٣١',
  'التلاتة: الجزمة (مقاس الرجل)، العملية القديمة، الإيد',
  '٣٢٤',
  '٥٥١٨٢',
  '٤٦٨',
  'KM468 0345 FIRST FERRY',
  'ميناء سفاجا، الساعة ٧:٣٠',
  'كتاب ليلى',
  'الاسم رشدي عزمي، ميناء سفاجا، الساعة ٧:٣٠',
];

export const lastTrain: ScenarioServer<TeamState> = {
  answers: () => ANSWER_KEY.map((text, i) => ({ stepId: `s${i}`, label: PROGRESS[i]!.label, text })),
  id: 'last-train',
  openingPager: ['النيابة: الكل متأكد إن رشدي قتل فؤاد وهرب. اتأكدوا بنفسكم.'],
  createTeam: () => ({ step: 0, pins: [], ending: null }),
  view,
  act,
  progress: (s) =>
    s.step >= STAGES
      ? { stepId: 'done', label: 'حلّوا القضية', hints: [] }
      : { stepId: `s${s.step}`, ...PROGRESS[s.step]! },
  timeUp(s) {
    s.ending = 'late';
  },
};
