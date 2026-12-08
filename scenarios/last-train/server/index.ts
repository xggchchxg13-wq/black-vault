// SERVER ONLY. Answers live here; the web app must never import this folder.
import type { ActionOutcome, ScenarioServer } from '@bv/engine';
import type { Evidence, Reveal, TrainView } from '../shared.ts';

export interface TeamState {
  /** 0-based stage; 9 = solved. */
  step: number;
  /** Which of the two true contradictions the team pinned in stage 1 (it orders the first reveal). */
  pinned: 'salwa' | 'sabry' | null;
  ending: 'solved' | 'late' | null;
}

export const STAGES = 9;

/** Minutes since 21:00 on the night of the case (the scene's timeline unit). */
export const m = (h: number, mm: number) => ((h < 21 ? h + 24 : h) - 21) * 60 + mm;

/** Arabic digits to Latin, drop spaces and punctuation, fold alef forms. */
export const norm = (v: unknown) =>
  String(typeof v === 'string' ? v : '')
    .slice(0, 80)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\s‏‎:.,\-]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .toLowerCase();

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);

// ---------- evidence, sent only for the stage reached ----------
const TICKETS = [
  { name: 'م. عادل منسي', berth: '٢ / ٤ / أ', holes: '● ▲' },
  { name: 'مراد غنيم', berth: '٢ / ٤ / ب', holes: '● ▲ ✚' },
  { name: 'د. سلوى حمدي', berth: '٢ / ٣ / أ', holes: '● ▲' },
  { name: 'ليلى رزق', berth: '٢ / ٥ / أ', holes: '● ▲' },
  { name: 'فوقية عبد الصمد', berth: '٢ / ٦ / أ', holes: '● ▲' },
];
const PHRASE = 'عادل: الملف الأزرق ده أمانة معاكي يا دكتورة، لحد ما يوصل إيد القاضية في أسوان. ومحدش يعرف إنه معاكي.';
const LETTER = [
  'متقلقيش من كلام الدكتور يا منى،',
  'شوية تعب في القلب، والباقي عنيد زي ما انتي عارفة.',
  'هتسمعي صوتي في التليفون قريب.',
  'ورق الشغل كله مع ناس أمينة.',
  'صدّقيني، هكون في أمان ودفا في مكان تاني.',
  'لو حد سألك، قوليله أبويا رجّع اللي استلفه.',
];
const RECEIPT = { stampOver: 'المنيا · 23:10', stampUnder: 'تحت الحبر: BS · 22:51', serialOver: 'MY-0472', serialUnder: 'BS-0472' };

function evidence(step: number): Evidence {
  switch (step) {
    case 3: return { tickets: TICKETS };
    case 4: return { phrase: PHRASE };
    case 5: return { letter: LETTER };
    case 6: return { receipt: RECEIPT };
    default: return {};
  }
}

// ---------- reveals ----------
function firstReveal(pinned: TeamState['pinned']): Reveal {
  const salwa = 'الدكتورة سلوى واقفة في الممر، وهي قالت إنها نامت من الساعة واحدة لحد الصبح';
  const sabry = 'الكمساري عند الباب الورّاني ماسك كشاف، وهو قال إنه فضل في مكانه عند الإشارة';
  const [first, second] = pinned === 'sabry' ? [sabry, salwa] : [salwa, sabry];
  return {
    title: 'في ٣:٤٢، اتنين مش في المكان اللي قالوه',
    text: `ليلى صحيت على الفرملة وبصّت من الستارة: ${first}. وفي نفس اللحظة، ${second}. شهادتين بيقعوا مع بعض في لحظة ما القطر وقف في الضلمة. وفوقية صحيت على صوت فرملة... بس ساعتها بتقول ٣:٣١.`,
  };
}

const REVEALS: Reveal[] = [
  { title: '', text: '' }, // stage 1 depends on the pinned ghost
  { title: 'الساعة ٣:٤٢ بالظبط', text: 'ساعة فوقية متأخرة ١١ دقيقة، يعني الفرملة كانت ٣:٤٢. القطر وقف في وسط الغيط في مكان مفيهوش محطة، في نفس اللحظة اللي سلوى كانت فيها في الممر.' },
  { title: 'إشارة كيلو ٤٦٨', text: 'الإشارة دي بقت حمرا من ٣:١٥ لحد ٣:٤٦: أطول من أي وقفة عادية. في كشك الإشارة نور، يعني فيه حد صاحي. حد طلب إن القطر يقف هنا.' },
  { title: 'مراد كان مفروض ينام جنب عادل', text: 'مراد اشترى السرير اللي جنب عادل في كابينة ٤ بعده بدقيقتين بس. والكمساري نقله لكابينة ٢ الساعة ٩:٥٠. هل الكمساري كان بيحمي عادل؟' },
  { title: 'الملف بقى مع سلوى', text: 'قبل نص الليل بربع ساعة، عادل سلّم الملف الأزرق للدكتورة سلوى وطلب منها توصله للقاضية في أسوان. يعني لو حد عايز الملف، مش هيلاقيه مع عادل.' },
  { title: '«مش هوصل»', text: 'عادل كان عارف من الأول إنه مش هيوصل أسوان، وكان بيطمّن بنته إنه هيبقى في أمان. ده مش خطف. ده راجل اختار يختفي.' },
  { title: 'التلغراف اتبعت من بني سويف', text: 'الساعة ١١:١٠ القطر كان ماشي بين بني سويف والمنيا ومفيش مكتب، فالختم مزوّر. الختم الحقيقي تحت الحبر: بني سويف ٢٢:٥١، وقت ما القطر كان واقف هناك. مراد غيّر المكتب والوقت علشان لو حد سأل، يدوّر على التلغراف في مكتب المنيا ومايلاقيش حاجة. بس نسخة مكتب بني سويف بتقول: «الهدف في عربة ٢ كابينة ٤. منتظر التعليمات». مراد كان بيبلّغ عن عادل من أول الليلة.' },
  { title: 'كل الخيوط بتلفّ حوالين الكوبري', text: 'كمساري فقد ابنه. دكتورة كانت ماسكة إيده وهو بيموت. مهندس مضى على الكوبري وهو مصدّق. وشركة كسبت. محدش في القطر ده غريب عن التاني... غير ليلى والحاجة فوقية.' },
  { title: 'مفيش خاطف', text: 'روايتكم صح. الليلة هتتعاد قدامكم زي ما حصلت بالظبط.' },
];

function view(s: TeamState): TrainView {
  const solved = Math.min(s.step, STAGES);
  return {
    step: s.step,
    reveals: Array.from({ length: solved }, (_, i) => (i === 0 ? firstReveal(s.pinned) : REVEALS[i]!)),
    evidence: s.step < STAGES ? evidence(s.step) : {},
    ending: s.ending,
  };
}

// ---------- checks ----------
const BOARD_LINKED = ['أ', 'ب', 'ج', 'د', 'هـ'];
const BOARD_CARDS = new Set([...BOARD_LINKED, 'و']);
const STORY = [2, 2, 1, 1, 2];

/** Any 4 strings that tie the five related cards into one web count; Laila's card (و) must stay loose. */
export function checkBoard(raw: unknown): string | null {
  const list = Array.isArray(raw) ? raw.slice(0, 20) : [];
  const edges = new Set<string>();
  for (const e of list) {
    if (!Array.isArray(e) || e.length !== 2) continue;
    const [a, b] = e as unknown[];
    if (typeof a !== 'string' || typeof b !== 'string' || a === b || !BOARD_CARDS.has(a) || !BOARD_CARDS.has(b)) continue;
    edges.add([a, b].sort().join('|'));
  }
  const par: Record<string, string> = Object.fromEntries(BOARD_LINKED.map((x) => [x, x]));
  const find = (x: string): string => (par[x] === x ? x : (par[x] = find(par[x]!)));
  let stray = false;
  for (const e of edges) {
    const [a, b] = e.split('|') as [string, string];
    if (a === 'و' || b === 'و') { stray = true; continue; }
    par[find(a)] = find(b);
  }
  const one = BOARD_LINKED.every((x) => find(x) === find('أ'));
  if (stray) return 'فيه ورقة مالهاش علاقة بالباقي، شيل خيوطها.';
  if (!one) return 'لسه فيه ورقة مش متوصّلة بالباقي.';
  if (edges.size !== 4) return `استعمل ٤ خيوط بالظبط (عندك ${edges.size}).`;
  return null;
}

const wrong = (note: string): ActionOutcome => ({ correct: false, note });
const stale: ActionOutcome = { correct: false, note: 'المرحلة دي اتحلّت خلاص.' };

/** The stage each action answers. */
const STAGE_OF: Record<string, number> = { pin: 0, watch: 1, km: 2, tickets: 3, give: 4, letter: 5, telegram: 6, board: 7, story: 8 };

function act(s: TeamState, raw: unknown): ActionOutcome {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const stage = STAGE_OF[String(a.type)];
  if (stage === undefined || s.ending) return stale;
  if (stage !== s.step) return stale;

  let miss: string | null = null;
  switch (a.type) {
    case 'pin': {
      const t = num(a.t);
      const salwa = a.subject === 'salwa' && t >= m(3, 40) && t < m(3, 44);
      const sabry = a.subject === 'sabry' && t >= m(3, 40) && t < m(3, 43);
      if (salwa || sabry) s.pinned = salwa ? 'salwa' : 'sabry';
      else miss = 'الشبح ده متّسق مع باقي الشهادات في اللحظة دي.';
      break;
    }
    case 'watch':
      if (num(a.mins) !== 3 * 60 + 42) miss = 'ده مش الوقت الحقيقي. قارن ساعتها بساعة الرصيف.';
      break;
    case 'km':
      if (norm(a.value) !== '468') miss = 'الرقم ده مش مكان الوقفة. اتأكد إنك على ٣:٤٢.';
      break;
    case 'tickets':
      if (num(a.who) !== 1 || num(a.comp) !== 4) miss = 'مش مظبوط. ارفع التذاكر للنور وبص على العلامات.';
      break;
    case 'give':
      if (num(a.choice) !== 1) miss = 'مش ده اللي اتقال. اسمع تاني.';
      break;
    case 'letter':
      if (norm(a.value) !== norm('مش هوصل')) miss = 'مش دي الرسالة. اطوي الجواب لحد الآخر.';
      break;
    case 'telegram':
      if (num(a.choice) !== 1) miss = 'مش مظبوط. القطر كان فين الساعة ١١:١٠؟';
      break;
    case 'board':
      miss = checkBoard(a.edges);
      break;
    case 'story': {
      const got = Array.isArray(a.answers) ? a.answers : [];
      if (got.length !== STORY.length || got.some((v) => typeof v !== 'number')) return wrong('جاوب على الأسئلة الخمسة.');
      if (!STORY.every((k, i) => got[i] === k)) miss = 'الرواية فيها حاجة مش مظبوطة. راجع الأدلة، وجرّب تاني.';
      break;
    }
  }
  if (miss) return wrong(miss);

  s.step++;
  if (s.step === STAGES) s.ending = 'solved';
  return { correct: true, chapterCompleted: true };
}

const PROGRESS: { label: string; hints: string[] }[] = [
  { label: 'المرحلة 1: أشباح الشهادات', hints: ['الأشباح بتتزحم ساعة ما القطر وقف في الضلمة. اسحبوا الوقت لآخر الليل.', 'قارنوا شهادة ليلى بشهادة سلوى حوالين الساعة ٣:٤٠.', 'عند ٣:٤٢ دوسوا على شبح سلوى اللي في الممر، وبعدين «ثبّت التناقض هنا».'] },
  { label: 'المرحلة 2: ساعة الحاجة فوقية', hints: ['بصّوا على ساعة الرصيف في رمسيس لحظة قيام القطر (أول الشريط)، وقارنوها بساعة فوقية في نفس اللحظة.', 'ساعتها متأخرة ١١ دقيقة. زوّدوهم على ٣:٣١.'] },
  { label: 'المرحلة 3: الشباك خريطة', hints: ['اسحبوا الوقت لـ ٣:٤٢ بالظبط، وبصّوا في الشبابيك اللي في النص.', 'جنب الإشارة الحمرا فيه عمود أبيض صغير عليه رقم.'] },
  { label: 'المرحلة 4: خرامة الكمساري', hints: ['دوسوا «ارفع للنور» علشان الخروم تبان، وبصّوا على الدليل اللي فوق التذاكر.', 'التذكرة اللي فيها علامة ✚ هي اللي سريرها اتغيّر. الكابينة الأصلية مكتوبة على التذكرة نفسها.'] },
  { label: 'المرحلة 5: السمّاعة على الحيطة', hints: ['الكلام ده اتقال قبل ما الناس تنام، قبل نص الليل.', 'جرّبوا الوقت بين ١١:٤٥ و١١:٥٥، وحرّكوا السماعة ناحية باب الكابينة (الناحية الشمال من الشريط).'] },
  { label: 'المرحلة 6: جواب لمنى', hints: ['حرّكوا «اطوي الجواب» لحد الآخر. اللي هيفضل باين هو أول حرف من كل سطر.', 'اقروا الحروف من فوق لتحت.'] },
  { label: 'المرحلة 7: التلغراف', hints: ['اسحبوا الوقت لـ ١١:١٠ وبصّوا على المكان تحت الساعة فوق.', 'استعملوا العدسة على الختم ورقم الإيصال: الحبر الأصلي باين تحت. وبعدين اتأكدوا من شريط الوقت إن القطر كان في المحطة دي ساعتها.'] },
  { label: 'المرحلة 8: لوحة الأدلة', hints: ['دوسوا على ورقة وبعدين على ورقة تانية علشان توصلوهم. دوسوا تاني على نفس الخيط علشان تشيلوه.', 'الخيوط الصح: الكوبري في النص. ابن صبري، والدكتورة، والمهندس، والشركة.'] },
  { label: 'المرحلة 9: إعادة تمثيل الليلة', hints: ['كل إجابة ليها دليل اتحلّ قبل كده: الجواب، والساعة، والتذاكر، والسماعة، والتلغراف.', 'محدش اتخطف. فكّروا مين كان مستني الوقفة قبل ما تحصل، ومين شايل الملف دلوقتي.', 'ارجعوا لأشباح الساعة ٣:٤٢: مين كان عند الباب الورّاني وقال إنه ماتحركش؟ وشوفوا كمان مين صحي قبل ما الإشارة تبقى حمرا.'] },
];

export const lastTrain: ScenarioServer<TeamState> = {
  id: 'last-train',
  openingPager: ['النيابة: عندكم لحد الفجر. كل اللي في القطر بيقول الحقيقة... بس مش كلها.'],
  createTeam: () => ({ step: 0, pinned: null, ending: null }),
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
