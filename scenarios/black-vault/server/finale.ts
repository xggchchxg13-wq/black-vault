// SERVER ONLY. Chapters 5 to 7: the terminal, the board and the vault. Everything here is built from the team's earlier answers.
import type { ActionOutcome } from '@bv/engine';
import type { BlackVaultView, Evidence, Step, Transfer } from '../shared.ts';
import { rng, shuffled } from './random.ts';
import { TRANSCRIPT } from './chapter3.ts';

/** The payment lines of the tape, shown again so the date is worked out from evidence, not memory. */
const HEARD = TRANSCRIPT.filter((l) => ['mansour-3', 'handler-4', 'handler-6'].includes(l.file)).map(({ who, text }) => ({ who, text }));

/** Taped to the screen by the bookbinder, who set this machine up. It explains extensions, not which one. */
const NOTE = [
  'الاسم اللي جنب كل جلسة، صاحبها بيكتبه بإيده. أي حد يكتب «أرشيف».',
  'اللي ما بيكدبش هو رقم التحويلة: كل حد داخل من بره بيدخل من تحويلة متاخدة من رقم حسابه.',
  'لو لقيتوا رقم الحساب، هتعرفوا مين اللي داخل.',
];

export interface FinaleInput {
  drawerWord: string;
  fast: number;
  account: string;
  /** Day of October 1995 on the right cassette. */
  tapeDay: number;
}

export interface FinaleState {
  password: string;
  ledger: Transfer[];
  reference: string;
  sessions: { pid: string; user: string; ext: string; since: string }[];
  mole: string;
  claims: { id: string; text: string }[];
  evidence: Evidence[];
  links: Record<string, string>;
  code: string;
  /** How the run ended: the fax reached the director, or another team won first and time ran out. */
  sentTo: 'director' | 'late' | null;
  /** Wrong calls (obeying the handler, faxing him): each locks that device for LOCK_MS. */
  wrongCalls: number;
}

export const LOCK_MS = 5 * 60 * 1000;
export const COMPUTER = { device: 'computer', label: 'الكمبيوتر' } as const;
export const FAX = { device: 'fax', label: 'الفاكس' } as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function createFinale(teamIndex: number, seed: number, from: FinaleInput): FinaleState {
  const r = rng(seed + (teamIndex + 1) * 49979687);
  const { account, fast, tapeDay, drawerWord } = from;
  const refs = shuffled(['TX-1184', 'TX-2307', 'TX-3951', 'TX-4420', 'TX-5063', 'TX-6718', 'TX-7249', 'TX-8836'], r);
  const other = () => String(1000000 + Math.floor(r() * 8999999));
  // The handler confirms the money on the tape itself ("وصل"), so the right transfer is dated the tape's day.
  const paid = `${tapeDay}.10.95`;
  const row = (i: number, date: string, to: string, amount: number): Transfer => ({ ref: refs[i]!, date, from: 'MANSOUR TRADING', to, amount });
  const ledger = shuffled(
    [
      row(0, paid, account, 250000),
      row(1, `${tapeDay - 2}.10.95`, account, 40000),
      row(2, `${tapeDay + 3}.10.95`, account, 15000),
      row(3, paid, other(), 250000),
      row(4, paid, other(), 18000),
      row(5, `${tapeDay + 1}.10.95`, other(), 250000),
      row(6, `${tapeDay - 1}.10.95`, other(), 7500),
    ],
    r,
  );

  const ext = account.slice(-3);
  const pids = shuffled(['204', '317', '458', '562', '691'], r);
  const exts = shuffled(['110', '245', '388', '514', '733', '862', '907'].filter((e) => e !== ext), r);
  const sessions = shuffled(
    [
      { pid: pids[0]!, user: 'SYSOP', ext, since: '05:02' },
      { pid: pids[1]!, user: 'ARCHIVE', ext: exts[0]!, since: '05:03' },
      { pid: pids[2]!, user: 'SYSOP', ext: exts[1]!, since: '23:40' },
      { pid: pids[3]!, user: 'GUEST', ext: exts[2]!, since: '01:15' },
      { pid: pids[4]!, user: 'DIRECTOR', ext: exts[3]!, since: '18:20' },
    ],
    r,
  );

  const cards: (Evidence & { claim?: string })[] = [
    { id: '', kind: 'TAPE', text: `Cassette ${tapeDay}.10.95: Mansour with a second man.`, claim: 'met' },
    { id: '', kind: 'TAPE', text: `Cassette ${tapeDay + 1}.10.95: songs, no voices.` },
    { id: '', kind: 'BANK', text: `${refs[0]}: 250,000 from Mansour to account ${account}.`, claim: 'paid' },
    { id: '', kind: 'BANK', text: `${refs[3]}: 250,000 from Mansour to account ${ledger.find((t) => t.ref === refs[3])!.to}.` },
    { id: '', kind: 'PHONE', text: 'الكيميائي: الميعاد اتغيّر ومحدش قالّي مين غيّره.', claim: 'changed' },
    { id: '', kind: 'PHONE', text: 'الساعاتي: أنا قدام المخزن. المكان هادي زيادة.' },
    { id: '', kind: 'DRAFT', text: 'الصامت: القائد بس اللي كان عارف إحنا فين.', claim: 'knew' },
    { id: '', kind: 'CALL', text: 'الصامت: رنّة واحدة للورّاق.' },
  ];
  const ids = shuffled(['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8'], r);
  cards.forEach((c, i) => (c.id = ids[i]!));
  const links = Object.fromEntries(cards.filter((c) => c.claim).map((c) => [c.claim!, c.id]));

  return {
    password: `${drawerWord}${pad(fast)}`,
    ledger,
    reference: refs[0]!,
    sessions,
    mole: pids[0]!,
    claims: [
      { id: 'met', text: 'القائد قابل منصور بنفسه.' },
      { id: 'paid', text: 'وقبض تمن الخلية.' },
      { id: 'changed', text: 'ميعاد المخزن اتغيّر من ورا الخلية.' },
      { id: 'knew', text: 'ومحدش غيره كان يعرف مكانهم.' },
    ],
    evidence: shuffled(cards, r).map(({ id, kind, text }) => ({ id, kind, text })),
    links,
    code: `${pad(tapeDay)}${pad(fast)}${account.slice(-2)}`,
    sentTo: null,
    wrongCalls: 0,
  };
}

type FinaleView = Pick<BlackVaultView, 'login' | 'terminal' | 'board' | 'vault' | 'ending'>;

const ENDINGS = {
  late: [
    'الساعة جت ٦، وإنتوا لسه ما فتحتوش.',
    'رجالة منصور دخلوا المحل، وشالوا الخزنة زي ما هي.',
    'وأسماء كل العملا اللي جواها بقت عند منصور.',
  ],
  director: [
    'مبروك! الفاكس وصل لمدير الأرشيف قبل الساعة ٦.',
    'القائد اتقبض عليه وهو بيحرق ورق في مكتبه.',
    'ومفيش جهاز كان هيبعت أسماء. القائد اخترعه علشان تفتحوا له الخزنة.',
  ],
};

export function viewFinale(s: FinaleState | undefined, reached: (step: Step) => boolean): FinaleView {
  const none = { login: null, terminal: null, board: null, vault: null, ending: null };
  if (!s) return none;
  // Another team won first: time is up, whatever this team had reached.
  // Rooms saved before the lock rules may hold 'handler' or 'obeyed': those runs ended in defeat too.
  if (s.sentTo && s.sentTo !== 'director') return { ...none, ending: { to: 'late', lines: ENDINGS.late } };
  return {
    login: reached('login')
      ? { memo: ['كلمة السر = الكلمة اللي فتحت درجي،', 'وبعدها الدقايق اللي موبايل صاحبه الساعاتي كان مقدّمها (رقمين).'] }
      : null,
    terminal: reached('ledger')
      ? {
          // Both were already found by the team; the code starts with the tape's day.
          known: { account: s.ledger.find((t) => t.ref === s.reference)!.to, tape: `${s.code.slice(0, 2)}.10.95` },
          heard: HEARD,
          note: reached('trace') ? NOTE : null,
          ledger: s.ledger, sessions: reached('trace') ? s.sessions : null, solved: reached('board') }
      : null,
    board: reached('board') ? { claims: s.claims, evidence: s.evidence, solved: reached('vault') ? s.links : null } : null,
    vault: reached('vault')
      ? {
          riddle: ['يوم الشريط (رقمين)', 'الدقايق اللي موبايل الساعاتي كان مقدّمها (رقمين)', 'آخر رقمين من حساب الراجل'],
          open: reached('choice'),
        }
      : null,
    ending: reached('done') && s.sentTo ? { to: s.sentTo, lines: ENDINGS[s.sentTo] } : null,
  };
}

const wrong = (note: string): ActionOutcome => ({ correct: false, note });
const stale: ActionOutcome = { correct: false, note: 'مفيش حاجة بتحصل.' };
const text = (v: unknown) => (typeof v === 'string' ? v.toUpperCase().trim().slice(0, 40) : '');

export function actFinale(team: { step: Step; finale: FinaleState }, a: Record<string, unknown>): ActionOutcome {
  const s = team.finale;
  if (!s) return stale;
  switch (a.type) {
    case 'login':
      if (team.step !== 'login') return stale;
      if (text(a.password) !== s.password) return wrong('ACCESS DENIED');
      team.step = 'ledger';
      return { correct: true, note: 'ACCESS GRANTED' };
    case 'flag':
      if (team.step !== 'ledger') return stale;
      if (text(a.reference) !== s.reference) return wrong('REFERENCE REJECTED');
      team.step = 'trace';
      return {
        correct: true,
        note: 'الحوالة اتسجلت. بس فيه حد داخل على الجهاز معاكم.',
        pager: ['الأرشيف: أنا شايفكم على السيستم. اقفلوا الجهاز حالًا.'],
      };
    case 'kill':
      if (team.step !== 'trace') return stale;
      if (a.pid !== s.mole) return wrong('قطعتوا جلسة غلط. هو لسه شايفكم.');
      team.step = 'board';
      return { correct: true, note: 'جلسته اتقطعت. رتّبوا القضية.', chapterCompleted: true };
    case 'obey':
      if (team.step !== 'trace') return stale;
      s.wrongCalls = (s.wrongCalls ?? 0) + 1;
      return {
        correct: false,
        note: 'قفلتوا الجهاز. الورّاق كان مأمّنه، فهيرجع يشتغل لوحده بعد ٥ دقايق، والقائد لسه على الخط.',
        lock: { ...COMPUTER, ms: LOCK_MS },
        pager: ['الأرشيف: برافو. بتسمعوا الكلام. خليكم مكانكم.'],
      };
    case 'board': {
      if (team.step !== 'board') return stale;
      const given = (a.links && typeof a.links === 'object' ? a.links : {}) as Record<string, unknown>;
      if (!Object.entries(s.links).every(([claim, card]) => given[claim] === card)) return wrong('فيه دليل مش راكب على الاتهام.');
      team.step = 'vault';
      return {
        correct: true,
        note: 'القضية كملت. الخزنة قدامكم.',
        chapterCompleted: true,
        pager: ['الأرشيف: أنا في الطريق. محدش يفتح الخزنة غيري.'],
      };
    }
    case 'vault':
      if (team.step !== 'vault') return stale;
      if (a.code !== s.code) return wrong('العجل لفّ والباب ما اتحركش.');
      team.step = 'choice';
      return { correct: true, note: 'الخزنة اتفتحت.', pager: ['الأرشيف: ابعتوا كل اللي جواها لفاكسي أنا. دلوقتي.'] };
    case 'send':
      if (team.step !== 'choice' || (a.to !== 'handler' && a.to !== 'director')) return stale;
      if (a.to === 'handler') {
        s.wrongCalls = (s.wrongCalls ?? 0) + 1;
        return {
          correct: false,
          note: 'الفاكس راح للقائد، ورد بكلمة واحدة: "شاطرين." بس الورّاق كان سايب نسخة تانية في الخزنة. الفاكس سخن وفصل، وهيرجع بعد ٥ دقايق.',
          lock: { ...FAX, ms: LOCK_MS },
        };
      }
      s.sentTo = 'director';
      team.step = 'done';
      return { correct: true, note: 'الفاكس اتبعت.', chapterCompleted: true };
    default:
      return stale;
  }
}
