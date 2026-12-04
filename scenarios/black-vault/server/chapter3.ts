// SERVER ONLY. Chapter 3: the tapes. Answer pools need at least as many entries as the maximum team count (6).
import type { ActionOutcome } from '@bv/engine';
import type { BlackVaultView, Cassette, Owner, Shape, Step, TapePiece } from '../shared.ts';
import { rng, shuffled } from './random.ts';

const SHAPES: Shape[] = ['triangle', 'square', 'circle', 'cross'];
const MEMBERS: Owner[] = ['watchmaker', 'chemist', 'silent', 'bookbinder'];
const DESCRIBE: Record<Owner, string> = {
  watchmaker: 'اللي تروسه ما بتشتغلش ناشفة',
  chemist: 'اللي صوابعه بتصفرّ',
  silent: 'اللي ما بيكتبش',
  bookbinder: 'اللي إيده بتلزق، يعني أنا',
};

/** Dial position that plays the tape at its true speed. */
const SPEEDS = [0.75, 0.8, 0.85, 1.15, 1.2, 1.25];
const HISS = [2, 3, 4, 6, 7, 8];
const NUMBERS = ['4029173', '7316508', '2865941', '9140627', '5783026', '6208495'];
const DTMF_LOW = [697, 770, 852, 941];
const DTMF_HIGH = [1209, 1336, 1477];

export const TRANSCRIPT = [
  { who: 'mansour', file: 'mansour-1', text: 'اتأخرت. أنا ما بحبش أستنى.' },
  { who: 'handler', file: 'handler-2', text: 'اللي معايا يستاهل الاستنى. المخزن، ليلة الخميس. كلهم هيكونوا هناك.' },
  { who: 'mansour', file: 'mansour-3', text: 'والتمن؟' },
  { who: 'handler', file: 'handler-4', text: 'على نفس الحساب. استنى، هتأكدلك من البنك.' },
  { who: 'handler', file: 'handler-6', text: 'وصل. والورّاق... سيبه ليا. أنا وبس.' },
] as const;

export interface Chapter3State {
  cassettes: Cassette[];
  target: string;
  card: string[];
  legend: { shape: Shape; who: Owner }[];
  pieces: TapePiece[];
  order: string[];
  speed: number;
  reversed: boolean;
  hiss: number;
  number: string;
  /** Day of October 1995 on the right cassette. */
  day: number;
}

/** Keypad position of a digit as its two tone frequencies. */
export function dtmf(digit: string): [number, number] {
  const at = digit === '0' ? 10 : Number(digit) - 1;
  return [DTMF_LOW[Math.floor(at / 3)]!, DTMF_HIGH[at % 3]!];
}

/** `fast` is the watchmaker's offset from chapter 2, unique per team, which dates the right cassette. */
export function createChapter3(teamIndex: number, seed: number, fast: number): Chapter3State {
  const room = rng(seed ^ 0x3c3c);
  const own = <T>(pool: T[]) => shuffled(pool, room)[teamIndex % pool.length]!;
  const speed = own(SPEEDS);
  const hiss = own(HISS);
  const number = own(NUMBERS);

  const r = rng(seed + (teamIndex + 1) * 15485863);
  const legend = shuffled(SHAPES, r).map((shape, i) => ({ shape, who: MEMBERS[i]! }));
  const member = shuffled(MEMBERS, r)[0]!;
  const shape = legend.find((l) => l.who === member)!.shape;
  const side = r() < 0.5 ? 'A' : 'B';
  const otherSide = side === 'A' ? 'B' : 'A';
  const [s1, s2, s3] = shuffled(SHAPES.filter((s) => s !== shape), r) as [Shape, Shape, Shape];
  // Days before 2 November 1995, counted back into October.
  const date = (days: number) => `${33 - days}.10`;
  const wanted = { date: date(fast), side, shape } as const;
  const decoys: Omit<Cassette, 'id'>[] = [
    { ...wanted, date: date(fast - 1) },
    { ...wanted, date: date(fast + 1) },
    { ...wanted, side: otherSide },
    { ...wanted, shape: s1 },
    { ...wanted, shape: s2 },
    { date: date(fast - 1), side: otherSide, shape: s3 },
    { date: date(fast + 1), side, shape: s1 },
  ];
  const ids = shuffled(['a', 'd', 'g', 'l', 'o', 'u', 'y', 'e'], r);
  const cassettes = shuffled([wanted, ...decoys], r).map((c, i) => ({ id: ids[i]!, ...c }));
  const target = cassettes.find((c) => c.date === wanted.date && c.side === side && c.shape === shape)!.id;

  // Seven pieces; each junction height is unique, so only one order gives a continuous wave.
  const joints = shuffled([8, 20, 32, 44, 56, 68, 80, 92], r);
  const pieceIds = shuffled(['b', 'f', 'k', 'm', 'q', 't', 'w'], r);
  const ordered: TapePiece[] = pieceIds.map((id, i) => ({
    id,
    points: [joints[i]!, ...Array.from({ length: 5 }, () => 5 + Math.floor(r() * 90)), joints[i + 1]!],
  }));
  let pieces = shuffled(ordered, r);
  if (pieces.every((p, i) => p === ordered[i])) pieces = [...pieces].reverse();

  return {
    cassettes,
    target,
    card: [
      'ليلة المخزن كانت ٢ نوفمبر.',
      'ارجع بالأيام لورا بعدد الدقايق اللي ساعة الساعاتي كانت سابقة بيها.',
      `الوش: ${side}.`,
      `والعلامة علامة ${DESCRIBE[member]}.`,
    ],
    legend,
    pieces,
    order: pieceIds,
    speed,
    reversed: r() < 0.5,
    hiss,
    number,
    day: 33 - fast,
  };
}

type Chapter3View = Pick<BlackVaultView, 'cassette' | 'splice' | 'deck' | 'dialled' | 'meeting'>;

export function viewChapter3(s: Chapter3State, reached: (step: Step) => boolean): Chapter3View {
  // Rooms saved before this chapter existed have no tapes; they must not crash a restarted server.
  if (!s) return { cassette: null, splice: null, deck: null, dialled: null, meeting: null };
  return {
    cassette: reached('cassette') ? { cassettes: s.cassettes, card: s.card, legend: s.legend, solved: reached('splice') } : null,
    splice: reached('splice')
      ? { pieces: reached('deck') ? s.order.map((id) => s.pieces.find((p) => p.id === id)!) : s.pieces, solved: reached('deck') }
      : null,
    // Physical readings of this team's tape; the deck in the browser reacts to them.
    deck: reached('deck') ? { headHz: Math.round(440 / s.speed), reversed: s.reversed, hiss: s.hiss, solved: reached('number') } : null,
    dialled: reached('number') ? { tones: [...s.number].map(dtmf), solved: reached('pages') } : null,
    meeting: reached('pages') ? TRANSCRIPT.map((l) => ({ ...l })) : null,
  };
}

const wrong = (note: string): ActionOutcome => ({ correct: false, note });
const right = (note: string): ActionOutcome => ({ correct: true, note });
const stale: ActionOutcome = { correct: false, note: 'مفيش حاجة بتحصل.' };

export function actChapter3(team: { step: Step; tapes: Chapter3State }, a: Record<string, unknown>): ActionOutcome {
  const s = team.tapes;
  switch (a.type) {
    case 'cassette':
      if (team.step !== 'cassette') return stale;
      if (a.id !== s.target) return wrong('شريط عليه أغاني. مش ده.');
      team.step = 'splice';
      return right('هو ده. بس الشريط متقطّع.');
    case 'splice': {
      if (team.step !== 'splice') return stale;
      const order = Array.isArray(a.order) ? a.order : [];
      if (order.length !== s.order.length || !s.order.every((id, i) => order[i] === id)) {
        return wrong('اللحامات مش راكبة. الموجة بتنط.');
      }
      team.step = 'deck';
      return right('الشريط اتلحم. ركّبوه على المسجّل.');
    }
    case 'deck':
      if (team.step !== 'deck') return stale;
      if (typeof a.speed !== 'number' || Math.abs(a.speed - s.speed) > 0.01 || a.reversed !== s.reversed || a.hiss !== s.hiss) {
        return wrong('الصوت لسه ملخبط.');
      }
      team.step = 'number';
      return right('الصوت وضح. حد بيطلب رقم.');
    case 'number':
      if (team.step !== 'number') return stale;
      if (a.number !== s.number) return wrong('الرقم ده مش موجود في البنك.');
      team.step = 'pages';
      return {
        correct: true,
        note: 'رقم الحساب مظبوط. الشريط كمّل لآخره.',
        chapterCompleted: true,
        pager: ['الأرشيف: إيه اللي بتسمعوه عندكم؟ الشرايط دي مفبركة. سيبوها.'],
      };
    default:
      return stale;
  }
}
