// SERVER ONLY. Chapter 4: the basement under the shop.
import type { ActionOutcome } from '@bv/engine';
import type { BlackVaultView, Plaque, Point, Shape, Step } from '../shared.ts';
import { rng, shuffled, type Rng } from './random.ts';

export const MAP_W = 13;
export const MAP_H = 9;
const SHAPES: Shape[] = ['triangle', 'square', 'circle', 'cross'];
const DOORS = ['3815', '6274', '9142', '4568', '7391', '2956'];
const MOVES: Record<string, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

export interface Chapter4State {
  /** Rows of '#' wall and '.' floor. */
  map: string[];
  pos: Point;
  spots: Point[];
  door: Point;
  plaques: Plaque[];
  pages: string[][];
  found: boolean[];
  code: string;
  /** Which fuse switches start flipped. */
  switches: boolean[];
}

/** Depth-first maze on the odd cells, so every floor cell is reachable. */
function carve(r: Rng): string[][] {
  const g = Array.from({ length: MAP_H }, () => Array.from({ length: MAP_W }, () => '#'));
  const stack: Point[] = [{ x: 1, y: 1 }];
  g[1]![1] = '.';
  while (stack.length) {
    const { x, y } = stack[stack.length - 1]!;
    const next = shuffled(Object.values(MOVES), r).find(([dx, dy]) => g[y + dy * 2]?.[x + dx * 2] === '#');
    if (!next) {
      stack.pop();
      continue;
    }
    const [dx, dy] = next;
    g[y + dy]![x + dx] = '.';
    g[y + dy * 2]![x + dx * 2] = '.';
    stack.push({ x: x + dx * 2, y: y + dy * 2 });
  }
  return g;
}

/** Follow a string of U/D/L/R moves over open floor; null if it walks into a wall. */
export function walk(map: string[], from: Point, path: string): Point | null {
  let { x, y } = from;
  for (const m of path) {
    const move = MOVES[m];
    if (!move) return null;
    x += move[0];
    y += move[1];
    if (map[y]?.[x] !== '.') return null;
  }
  return { x, y };
}

/** Fewest switch presses that light every lamp. */
export function fewestPresses(switches: boolean[]): number {
  let best = Infinity;
  for (let k = 0; k < 1 << switches.length; k++) {
    const presses = switches.map((_, i) => !!(k & (1 << i)));
    if (lamps(switches.map((v, i) => v !== presses[i])).every(Boolean)) best = Math.min(best, presses.filter(Boolean).length);
  }
  return best;
}

/** Target length of the shortest full basement route, and how far a team's may stray from it. */
export const ROUTE_AIM = 34;
export const ROUTE_SLACK = 2;
/** How far the lamp lets a team see, in cells; the client draws the same radius. */
export const SIGHT = 2.6;

/**
 * Shortest walk from `start` that steps on every page spot and comes within sight of every mark.
 * Breadth-first over (cell, goals met): the basement is small enough to search exactly.
 */
export function route(map: string[], start: Point, spots: Point[], marks: Point[]): number {
  const goals = [
    ...spots.map((p) => (x: number, y: number) => x === p.x && y === p.y),
    ...marks.map((p) => (x: number, y: number) => Math.hypot(x - p.x, y - p.y) <= SIGHT),
  ];
  const full = (1 << goals.length) - 1;
  const met = (x: number, y: number) => goals.reduce((m, g, i) => (g(x, y) ? m | (1 << i) : m), 0);
  const key = (x: number, y: number, m: number) => (y * MAP_W + x) * 1024 + m;
  const first = { x: start.x, y: start.y, m: met(start.x, start.y), d: 0 };
  const seen = new Set([key(first.x, first.y, first.m)]);
  const queue = [first];
  for (let h = 0; h < queue.length; h++) {
    const { x, y, m, d } = queue[h]!;
    if (m === full) return d;
    for (const [dx, dy] of Object.values(MOVES)) {
      const nx = x + dx;
      const ny = y + dy;
      if (map[ny]?.[nx] !== '.') continue;
      const nm = m | met(nx, ny);
      if (seen.has(key(nx, ny, nm))) continue;
      seen.add(key(nx, ny, nm));
      queue.push({ x: nx, y: ny, m: nm, d: d + 1 });
    }
  }
  return Infinity;
}

/** Which lamps are lit after flipping these switches: each switch toggles itself and its neighbours. */
export function lamps(switches: boolean[]): boolean[] {
  return switches.map((_, i) => [i - 1, i, i + 1].filter((j) => switches[j]).length % 2 === 1);
}

export function createChapter4(teamIndex: number, seed: number): Chapter4State {
  const room = rng(seed ^ 0x4d4d);
  const code = shuffled(DOORS, room)[teamIndex % DOORS.length]!;
  const r = rng(seed + (teamIndex + 1) * 32452843);
  const start = { x: 1, y: 1 };
  const floor: Point[] = [];
  for (let y = 1; y < MAP_H; y += 2) for (let x = 1; x < MAP_W; x += 2) if (x + y > 4) floor.push({ x, y });
  // Every team gets a basement whose shortest full route sits in the same band, so no team walks twice as far.
  let layout: { map: string[]; door: Point; spots: Point[]; marks: Point[] } | null = null;
  let best = Infinity;
  for (let tries = 0; tries < 300; tries++) {
    const map = carve(r).map((row) => row.join(''));
    const [door, ...rest] = shuffled(floor, r) as [Point, ...Point[]];
    const spots = rest.slice(0, 3);
    const marks = rest.slice(3, 7);
    const off = Math.abs(route(map, start, spots, [...marks, door]) - ROUTE_AIM);
    if (off < best) {
      best = off;
      layout = { map, door, spots, marks };
    }
    if (off <= ROUTE_SLACK) break;
  }
  const { map, door, spots, marks } = layout!;
  const order = shuffled(SHAPES, r);
  const plaques = marks.map((p, i) => ({ ...p, shape: order[i]!, count: 0 }));
  const name: Record<Shape, string> = { triangle: 'المثلث', square: 'المربع', circle: 'الدايرة', cross: 'الصليب' };
  const asked = shuffled(plaques, r);
  asked.forEach((p, i) => (p.count = Number(code[i])));
  const [a, b, c, d] = asked.map((p) => name[p.shape]) as [string, string, string, string];
  const pages = [
    ['ورقة مقطوعة', `الباب الحديد بأربع أرقام. أولهم الشَرْطات اللي رسمتها عند ${a}.`],
    ['ورقة عليها بصمة صمغ', `تاني رقم عند ${b}، واللي بعده عند ${c}.`],
    ['آخر ورقة', `ورابع رقم عند ${d}. لو وصلتوا لهنا، يبقى إنتوا مش بتوعه.`],
  ];
  let switches: boolean[];
  // Same effort for every team: the panel always needs three or four presses, never one lucky tap.
  do switches = Array.from({ length: 6 }, () => r() < 0.5);
  while (lamps(switches).filter(Boolean).length > 4 || ![3, 4].includes(fewestPresses(switches)));

  return { map, pos: start, spots, door, plaques, pages, found: [false, false, false], code, switches };
}

type Chapter4View = Pick<BlackVaultView, 'basement' | 'fuses'>;

export function viewChapter4(s: Chapter4State | undefined, reached: (step: Step) => boolean): Chapter4View {
  // Rooms saved before this chapter existed have no state for it.
  if (!s) return { basement: null, fuses: null };
  return {
    basement: reached('pages')
      ? {
          map: s.map,
          pos: s.pos,
          spots: s.spots.map((p, i) => ({ ...p, page: s.found[i] ? s.pages[i]! : null })),
          door: { ...s.door, open: reached('power') },
          plaques: s.plaques,
        }
      : null,
    fuses: reached('power') ? { switches: s.switches, solved: reached('login') } : null,
  };
}

const wrong = (note: string): ActionOutcome => ({ correct: false, note });
const stale: ActionOutcome = { correct: false, note: 'مفيش حاجة بتحصل.' };

export function actChapter4(team: { step: Step; cellar: Chapter4State }, a: Record<string, unknown>): ActionOutcome {
  const s = team.cellar;
  if (!s) return stale;
  switch (a.type) {
    case 'pickup': {
      if (team.step !== 'pages') return stale;
      const page = Number(a.page);
      const spot = s.spots[page];
      const path = typeof a.path === 'string' ? a.path.slice(0, 2000) : '';
      const end = walk(s.map, s.pos, path);
      if (!spot || !end || end.x !== spot.x || end.y !== spot.y) return wrong('الضلمة لخبطتكم.');
      s.pos = end;
      s.found[page] = true;
      if (s.found.every(Boolean)) {
        team.step = 'door';
        return { correct: true, note: 'جمعتوا الورق التلاتة. دوّروا على الباب الحديد.' };
      }
      return { correct: true, note: 'لقيتوا ورقة.' };
    }
    case 'door':
      if (team.step !== 'door') return stale;
      if (a.code !== s.code) return wrong('الباب ما اتحركش.');
      s.pos = s.door;
      team.step = 'power';
      return { correct: true, note: 'الباب اتفتح على مخبأ، والنور مقطوع.' };
    case 'power': {
      if (team.step !== 'power') return stale;
      const presses = Array.isArray(a.presses) ? a.presses : [];
      const now = s.switches.map((v, i) => v !== (presses[i] === true));
      if (!lamps(now).every(Boolean)) return wrong('الفيوز ضرب. لسه فيه لمبات مطفية.');
      s.switches = now;
      team.step = 'login';
      return {
        correct: true,
        note: 'النور رجع، والجهاز اللي على المكتب اشتغل.',
        chapterCompleted: true,
        pager: ['الأرشيف: ما تلمسوش أي جهاز هناك. ده أمر.'],
      };
    }
    default:
      return stale;
  }
}
