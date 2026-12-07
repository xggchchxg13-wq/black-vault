// SERVER ONLY: chapter 2 answer pools. Each pool needs at least as many entries as the maximum team count (6).
import type { Owner, Trace } from '../shared.ts';

export const TRACE_OF: Record<Owner, Trace> = { watchmaker: 'oil', chemist: 'stain', silent: 'scratch', bookbinder: 'glue' };

export const HABITS = [
  'الساعاتي عمره ما مسك حاجة من غير ما يسيب عليها لمعة. تروسه ما بتشتغلش ناشفة.',
  'الكيميائي صوابعه ما بتنضفش. كل حاجة يلمسها بتصفرّ وريحتها حامضة.',
  'الصامت ما يعرفش حاجة اسمها جراب. تليفونه عايش في نفس الجيب مع المفاتيح والمطوة.',
  'وأنا؟ باقوم من على الشغل وإيدي لسه بتلزق، ووبر الورق طالع ورايا على كل حاجة.',
];

/** Pocket-watch stop times, 12-hour clock. Minutes stay between 05 and 25, so the hour hand is never near the next hour and no team gets a harder reading. */
export const STOPS = ['0310', '0815', '1020', '0605', '0125', '0920'];

export const DECOY_ALARMS = ['06:00', '07:30', '02:15', '11:45', '04:20', '09:50', '12:10', '05:35'];

export const T9_WORDS = ['AMBER', 'TOXIN', 'SEPIA', 'RESIN', 'OZONE', 'LEMON'];

/** No letter K: the tap-code square folds it into C. */
export const TAP_WORDS = ['CRANE', 'NIGHT', 'WHARF', 'ROPES', 'TIDES', 'GATES'];
export const GRID_KEYS = ['QASR', 'NILE', 'SAFAR', 'BAHR', 'MASR', 'RAML'];

/** Minutes the watchmaker keeps his phone ahead. */
export const FAST_BY = [7, 9, 11, 12, 8, 10];

/** The warehouse night, in true order. `{n}` is replaced with the watchmaker's offset. */
export const NIGHT: { from: Owner; text: string }[] = [
  { from: 'chemist', text: 'الورق خلص. هسلّمه للساعاتي عند المخزن.' },
  { from: 'watchmaker', text: 'للعلم: ساعة موبايلي مقدّمة {n} دقايق، ومش هظبطها.' },
  { from: 'silent', text: 'رنّة واحدة للورّاق. (يعني: وصلت)' },
  { from: 'watchmaker', text: 'أنا قدام المخزن. المكان هادي زيادة عن اللزوم.' },
  { from: 'chemist', text: 'موبايلي لسه على التوقيت الصيفي، ما رجّعتوش الساعة اللي زادت. المهم: الميعاد اتغيّر ومحدش قالّي مين غيّره.' },
  { from: 'bookbinder', text: 'ما تدخلوش. العربيات دي مش بتاعتنا.' },
  { from: 'silent', text: 'مكالمة صادرة للقائد. ما ردّش.' },
  { from: 'watchmaker', text: 'الباب بيتفتح من جوه.' },
];

export const DRAFT = 'القائد بس اللي كان عارف إحنا فين.';
