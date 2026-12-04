// SERVER ONLY. Chapter 2: the four phones.
import type { ActionOutcome } from '@bv/engine';
import type { BlackVaultView, NightCard, Owner, Phone, Step } from '../shared.ts';
import { DECOY_ALARMS, DRAFT, FAST_BY, GRID_KEYS, HABITS, NIGHT, STOPS, T9_WORDS, TAP_WORDS, TRACE_OF } from './content2.ts';
import { rng, shuffled } from './random.ts';

const OWNERS: Owner[] = ['watchmaker', 'chemist', 'silent', 'bookbinder'];

export interface Chapter2State {
  /** Owner of each phone, by position. */
  owners: Owner[];
  habits: string[];
  pin: string;
  alarms: string[];
  t9Word: string;
  tapWord: string;
  grid: string;
  /** Minutes the watchmaker's phone runs ahead. */
  fast: number;
  /** Cards sorted by what the phone clocks claim. */
  cards: NightCard[];
  /** Card ids in true order. */
  order: string[];
}

export function permutations<T>(items: T[]): T[][] {
  if (items.length < 2) return [items];
  return items.flatMap((x, i) => permutations(items.filter((_, j) => j !== i)).map((rest) => [x, ...rest]));
}

const KEYS = ['ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'];

/** Multi-tap keypresses: A = "2", B = "22", space = "0". */
export function multiTap(text: string): string {
  return [...text]
    .map((c) => {
      const k = KEYS.findIndex((letters) => letters.includes(c));
      return k < 0 ? '0' : String(k + 2).repeat(KEYS[k]!.indexOf(c) + 1);
    })
    .join(' ');
}

/** 5×5 square: the keyword first, then the rest of the alphabet, without K. */
export function square(key: string): string {
  return [...new Set(key + 'ABCDEFGHIJLMNOPQRSTUVWXYZ')].join('');
}

export function tapCode(word: string, grid: string): number[] {
  return [...word].flatMap((c) => {
    const i = grid.indexOf(c);
    return [Math.floor(i / 5) + 1, (i % 5) + 1];
  });
}

const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function createChapter2(teamIndex: number, seed: number): Chapter2State {
  // Same rule as chapter 1: shuffle each pool once per room, index by team.
  const room = rng(seed ^ 0x2c2c);
  const own = <T>(pool: T[]) => shuffled(pool, room)[teamIndex % pool.length]!;
  const owners = own(permutations(OWNERS));
  const pin = own(STOPS);
  const t9Word = own(T9_WORDS);
  const tapWord = own(TAP_WORDS);
  const grid = square(own(GRID_KEYS));
  const fast = own(FAST_BY);
  const start = own([0, 4, 9, 13, 17, 21]);

  const r = rng(seed + (teamIndex + 1) * 104729);
  const stop = `${pin.slice(0, 2)}:${pin.slice(2)}`;
  const alarms = shuffled([stop, ...shuffled(DECOY_ALARMS, r).slice(0, 4)], r);

  const ids = shuffled(['c', 'f', 'h', 'j', 'n', 'q', 's', 'w'], r);
  let at = 22 * 60 + 10 + start;
  const night = NIGHT.map((m, i) => {
    at += 3 + Math.floor(r() * 3);
    const shown = at + (m.from === 'watchmaker' ? fast : m.from === 'chemist' ? 60 : 0);
    return { shown, card: { id: ids[i]!, from: m.from, time: clock(shown), text: m.text.replace('{n}', String(fast)) } };
  });

  return {
    owners,
    habits: shuffled(HABITS, r),
    pin,
    alarms,
    t9Word,
    tapWord,
    grid,
    fast,
    cards: [...night].sort((a, b) => a.shown - b.shown).map((n) => n.card),
    order: night.map((n) => n.card.id),
  };
}

type Chapter2View = Pick<BlackVaultView, 'phones' | 'alarm' | 't9' | 'tap' | 'timeline' | 'reveal'>;

export function viewChapter2(s: Chapter2State, reached: (step: Step) => boolean): Chapter2View {
  const phones: Phone[] = s.owners.map((owner, i) => ({
    id: `p${i + 1}`,
    trace: TRACE_OF[owner],
    owner: reached('alarm') ? owner : null,
  }));
  const hours = Number(s.pin.slice(0, 2));
  const minutes = Number(s.pin.slice(2));
  return {
    phones: reached('tags') ? { list: phones, journal: s.habits } : null,
    alarm: reached('alarm')
      ? { hourAngle: (hours % 12) * 30 + minutes / 2, minuteAngle: minutes * 6, alarms: s.alarms, solved: reached('t9') }
      : null,
    t9: reached('t9')
      ? {
          drafts: [
            { title: 'Draft 1', keys: multiTap('CALL ME') },
            { title: 'Voicemail box', keys: multiTap(s.t9Word) },
          ],
          solved: reached('tap'),
        }
      : null,
    tap: reached('tap') ? { grid: s.grid, calls: tapCode(s.tapWord, s.grid), solved: reached('timeline') } : null,
    timeline: reached('timeline')
      ? { cards: reached('cassette') ? s.order.map((id) => s.cards.find((c) => c.id === id)!) : s.cards, solved: reached('cassette') }
      : null,
    reveal: reached('cassette') ? DRAFT : null,
  };
}

const upper = (v: unknown) => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 20) : '');
const wrong = (note: string): ActionOutcome => ({ correct: false, note });
const right = (note: string): ActionOutcome => ({ correct: true, note });
const stale: ActionOutcome = { correct: false, note: 'مفيش حاجة بتحصل.' };

export function actChapter2(team: { step: Step; night: Chapter2State }, a: Record<string, unknown>): ActionOutcome {
  const s = team.night;
  switch (a.type) {
    case 'tags': {
      if (team.step !== 'tags') return stale;
      const given = (a.owners && typeof a.owners === 'object' ? a.owners : {}) as Record<string, unknown>;
      // All or nothing, so the four cannot be found one at a time.
      if (!s.owners.every((owner, i) => given[`p${i + 1}`] === owner)) return wrong('التوزيعة دي مش راكبة. راجعوا العادات.');
      team.step = 'alarm';
      return right('كل موبايل رجع لصاحبه.');
    }
    case 'pin':
      if (team.step !== 'alarm') return stale;
      if (a.pin !== s.pin) return wrong('PIN غلط.');
      team.step = 't9';
      return right('موبايل الساعاتي فتح. فيه رسالة صوتية.');
    case 't9':
      if (team.step !== 't9') return stale;
      if (upper(a.word) !== s.t9Word) return wrong('البريد الصوتي رفض الكلمة.');
      team.step = 'tap';
      return right('البريد الصوتي بتاع الكيميائي فتح.');
    case 'tap':
      if (team.step !== 'tap') return stale;
      if (upper(a.word) !== s.tapWord) return wrong('مش دي كلمة الصامت.');
      team.step = 'timeline';
      return right('كل الموبايلات فتحت. رتّبوا الليلة.');
    case 'timeline': {
      if (team.step !== 'timeline') return stale;
      const order = Array.isArray(a.order) ? a.order : [];
      if (order.length !== s.order.length || !s.order.every((id, i) => order[i] === id)) {
        return wrong('الترتيب ده مستحيل يكون حصل.');
      }
      team.step = 'cassette';
      return {
        correct: true,
        note: 'ظهرت مسودة عمرها ما اتبعتت.',
        chapterCompleted: true,
        pager: ['الأرشيف: التليفونات دي متلاعب فيها. اقفلوها وابعتوهالي.'],
      };
    }
    default:
      return stale;
  }
}
