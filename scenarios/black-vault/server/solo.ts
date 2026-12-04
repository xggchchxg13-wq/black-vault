// SERVER ONLY. TEMPORARY: the correct next action for the solo test mode. Remove together with /solo.
import type { Point } from '../shared.ts';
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
