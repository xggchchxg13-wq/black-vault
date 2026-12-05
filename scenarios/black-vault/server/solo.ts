// SERVER ONLY. TEMPORARY: the correct next action for the solo test mode. Remove together with /solo.
import type { BookColor, Owner, Point, Shape } from '../shared.ts';
import { lamps, walk } from './chapter4.ts';
import type { TeamState } from './index.ts';

/** Shortest path over the basement floor, as U/D/L/R moves. */
function route(map: string[], from: Point, to: Point): string {
  const queue: [Point, string][] = [[from, '']];
  const seen = new Set([`${from.x},${from.y}`]);
  for (const [at, path] of queue) {
    if (at.x === to.x && at.y === to.y) return path;
    for (const m of 'UDLR') {
      const next = walk(map, at, m);
      if (next && !seen.has(`${next.x},${next.y}`)) {
        seen.add(`${next.x},${next.y}`);
        queue.push([next, path + m]);
      }
    }
  }
  return '';
}

function fuses(switches: boolean[]): boolean[] {
  for (let mask = 0; mask < 64; mask++) {
    const presses = switches.map((_, i) => Boolean(mask & (1 << i)));
    if (lamps(switches.map((v, i) => v !== presses[i])).every(Boolean)) return presses;
  }
  return [];
}

/** null where there is nothing to skip: the final choice is always left to the player. */
export function autoSolve(s: TeamState): unknown {
  const { night, tapes, cellar, finale } = s;
  switch (s.step) {
    case 'cipher':
      return { type: 'cipher', word: s.keyWord };
    case 'collate':
      return { type: 'collate', order: s.order };
    case 'shelf':
      return { type: 'pickBook', bookId: s.targetBook };
    case 'drawer':
      return { type: 'unlock', word: s.drawerWord };
    case 'tags':
      return { type: 'tags', owners: Object.fromEntries(night.owners.map((o, i) => [`p${i + 1}`, o])) };
    case 'alarm':
      return { type: 'pin', pin: night.pin };
    case 't9':
      return { type: 't9', word: night.t9Word };
    case 'tap':
      return { type: 'tap', word: night.tapWord };
    case 'timeline':
      return { type: 'timeline', order: night.order };
    case 'cassette':
      return { type: 'cassette', id: tapes.target };
    case 'splice':
      return { type: 'splice', order: tapes.order };
    case 'deck':
      return { type: 'deck', speed: tapes.speed, reversed: tapes.reversed, hiss: tapes.hiss };
    case 'number':
      return { type: 'number', number: tapes.number };
    case 'pages': {
      const page = cellar.found.indexOf(false);
      return { type: 'pickup', page, path: route(cellar.map, cellar.pos, cellar.spots[page]!) };
    }
    case 'door':
      return { type: 'door', code: cellar.code };
    case 'power':
      return { type: 'power', presses: fuses(cellar.switches) };
    case 'login':
      return { type: 'login', password: finale.password };
    case 'ledger':
      return { type: 'flag', reference: finale.reference };
    case 'trace':
      return { type: 'kill', pid: finale.mole };
    case 'board':
      return { type: 'board', links: finale.links };
    case 'vault':
      return { type: 'vault', code: finale.code };
    default:
      return null;
  }
}

const NAMES: Record<Owner, string> = { watchmaker: 'الساعاتي', chemist: 'الكيميائي', silent: 'الصامت', bookbinder: 'الورّاق' };
const COLORS: Record<BookColor, string> = { green: 'أخضر', black: 'أسود', brown: 'بني', white: 'أبيض', olive: 'زيتوني', red: 'أحمر' };
const SHAPES: Record<Shape, string> = { triangle: 'مثلث', square: 'مربع', circle: 'دايرة', cross: 'صليب' };
const MOVES: Record<string, string> = { U: 'فوق', D: 'تحت', L: 'شمال', R: 'يمين' };

const walkText = (path: string) =>
  (path.match(/(.)\1*/g) ?? []).map((run) => `${MOVES[run[0]!]} ${run.length}`).join('، ') || 'إنتوا هناك';

/** The current step's solution in words, matching what is on screen. */
export function soloAnswer(s: TeamState): string[] {
  const { night, tapes, cellar, finale } = s;
  switch (s.step) {
    case 'cipher':
      return [`الكلمة: ${s.keyWord}`];
    case 'collate':
      return ['رتّبوا الكراريس بحيث العلامة تنزل سلّمة: فوق خالص اللي علامتها في أقصى الشمال، وكل واحدة تحتها خطوة لليمين.'];
    case 'shelf': {
      const row = s.shelves.findIndex((books) => books.some((b) => b.id === s.targetBook));
      const at = s.shelves[row]!.findIndex((b) => b.id === s.targetBook);
      return [`كتاب ${COLORS[s.shelves[row]![at]!.color]}، الرف ${row + 1} من فوق، الكتاب رقم ${at + 1} من الشمال.`];
    }
    case 'drawer':
      return [`كلمة القفل: ${s.drawerWord}`];
    case 'tags':
      return night.owners.map((o, i) => `موبايل ${i + 1}: ${NAMES[o]}`);
    case 'alarm':
      return [`PIN: ${night.pin}`];
    case 't9':
      return [`الكلمة: ${night.t9Word}`];
    case 'tap':
      return [`الكلمة: ${night.tapWord}`];
    case 'timeline':
      return night.order.map((id, i) => {
        const card = night.cards.find((c) => c.id === id)!;
        const off = card.from === 'watchmaker' ? night.fast : card.from === 'chemist' ? 60 : 0;
        const [h, m] = card.time.split(':').map(Number) as [number, number];
        const real = (h * 60 + m - off + 1440) % 1440;
        const pad = (n: number) => String(n).padStart(2, '0');
        const note = off ? ` (الحقيقي ${pad(Math.floor(real / 60))}:${pad(real % 60)})` : '';
        return `${i + 1}. رسالة ${NAMES[card.from]} المكتوب عليها ${card.time}${note}`;
      });
    case 'cassette': {
      const c = tapes.cassettes.find((x) => x.id === tapes.target)!;
      return [`الشريط: ${c.date}.95، SIDE ${c.side}، علامة ${SHAPES[c.shape]}`];
    }
    case 'splice':
      return [
        'رقّموا الحتت من الشمال زي ما ظهرت أول مرة، والترتيب الصح:',
        tapes.order.map((id) => tapes.pieces.findIndex((p) => p.id === id) + 1).join(' ثم '),
      ];
    case 'deck':
      return [`DIRECTION: ${tapes.reversed ? 'REVERSE' : 'FORWARD'}`, `SPEED: ${tapes.speed.toFixed(2)}`, `TONE: ${tapes.hiss}`];
    case 'number':
      return [`رقم الحساب: ${tapes.number}`];
    case 'pages': {
      const page = cellar.found.indexOf(false);
      return ['أقرب طريق للورقة الجاية من البداية أو من آخر ورقة أخدتوها:', walkText(route(cellar.map, cellar.pos, cellar.spots[page]!))];
    }
    case 'door':
      return [`كود الباب: ${cellar.code}`, 'الطريق للباب من آخر ورقة:', walkText(route(cellar.map, cellar.pos, cellar.door))];
    case 'power':
      return [`من الوضع الأولاني، اقلبوا مرة واحدة المفاتيح (العد من الشمال): ${fuses(cellar.switches).flatMap((p, i) => (p ? [i + 1] : [])).join('، ')}`];
    case 'login':
      return [`PASSWORD: ${finale.password}`];
    case 'ledger':
      return [`دوسوا على الحوالة ${finale.reference} وبعدين "علّموا الحوالة".`];
    case 'trace':
      return [`دوسوا على الجلسة PID ${finale.mole} وبعدين "اقطعوا الجلسة".`];
    case 'board':
      return finale.claims.map((c) => `${c.text} ← ${finale.evidence.find((e) => e.id === finale.links[c.id])!.text}`);
    case 'vault':
      return [`كود الخزنة: ${finale.code}`];
    case 'choice':
      return ['مدير الأرشيف: النهاية الصح.', 'الناظر: النهاية السودا.'];
    default:
      return [];
  }
}
