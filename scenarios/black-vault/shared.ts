// Types shared by the server and client halves of BLACK VAULT. Types only: no data, no answers.

export type Step = 'cipher' | 'collate' | 'shelf' | 'drawer' | 'tags' | 'alarm' | 't9' | 'tap' | 'timeline' | 'cassette' | 'splice' | 'deck' | 'number' | 'pages' | 'door' | 'power' | 'login' | 'ledger' | 'trace' | 'board' | 'vault' | 'choice' | 'done';

export type Owner = 'watchmaker' | 'chemist' | 'silent' | 'bookbinder';
/** The physical mark left on a phone. */
export type Trace = 'oil' | 'stain' | 'scratch' | 'glue';

export interface Phone {
  id: string;
  trace: Trace;
  /** Null until the team has tagged all four correctly. */
  owner: Owner | null;
}

export interface NightCard {
  id: string;
  from: Owner;
  /** Time as the sender's phone clock shows it. */
  time: string;
  text: string;
}

export type BookColor = 'green' | 'black' | 'brown' | 'white' | 'olive' | 'red';

export type Shape = 'triangle' | 'square' | 'circle' | 'cross';

export interface Cassette {
  id: string;
  /** Day.month, 1995. */
  date: string;
  side: 'A' | 'B';
  shape: Shape;
}

export interface TapePiece {
  id: string;
  /** Wave heights 0..100 from the left edge to the right edge. */
  points: number[];
}

export interface Point {
  x: number;
  y: number;
}

export interface Plaque extends Point {
  shape: Shape;
  /** Chalk tally strokes drawn beside the shape. */
  count: number;
}

export interface Transfer {
  ref: string;
  date: string;
  from: string;
  to: string;
  amount: number;
}

export interface Evidence {
  id: string;
  kind: 'TAPE' | 'BANK' | 'PHONE' | 'DRAFT' | 'CALL';
  text: string;
}

export interface Strip {
  id: string;
  /** Column (0..7) of the collation mark on this section's spine fold. */
  mark: number;
  glyph: string;
}

export interface ShelfBook {
  id: string;
  color: BookColor;
  /** Visual variation only. */
  height: number;
  width: number;
}

export interface BookPage {
  text: string;
  /** Character offsets in `text` that have a pinhole under them. */
  holes: number[];
}

export interface BlackVaultView {
  step: Step;
  cipher: { card: string; scratch: { outer: string; inner: string }; solved: boolean };
  collate: { strips: Strip[]; solved: boolean } | null;
  shelf: { shelves: ShelfBook[][]; foundId: string | null } | null;
  book: { title: string; pages: BookPage[] } | null;
  drawer: { journal: string[] } | null;
  phones: { list: Phone[]; journal: string[] } | null;
  alarm: { hourAngle: number; minuteAngle: number; alarms: string[]; solved: boolean } | null;
  t9: { drafts: { title: string; keys: string }[]; solved: boolean } | null;
  tap: { grid: string; calls: number[]; solved: boolean } | null;
  timeline: { cards: NightCard[]; solved: boolean } | null;
  reveal: string | null;
  cassette: { cassettes: Cassette[]; card: string[]; legend: { shape: Shape; who: Owner }[]; solved: boolean } | null;
  splice: { pieces: TapePiece[]; solved: boolean } | null;
  deck: { headHz: number; reversed: boolean; hiss: number; solved: boolean } | null;
  dialled: { tones: [number, number][]; solved: boolean } | null;
  meeting: { who: 'mansour' | 'handler'; file: string; text: string }[] | null;
  basement: { map: string[]; pos: Point; spots: (Point & { page: string[] | null })[]; door: Point & { open: boolean }; plaques: Plaque[] } | null;
  fuses: { switches: boolean[]; solved: boolean } | null;
  login: { memo: string[] } | null;
  terminal: {
    /** What the team already worked out in chapter 3, so nobody is stuck on memory. */
    known: { account: string; tape: string };
    /** The tape lines about the payment, as the team heard them in chapter 3. */
    heard: { who: 'mansour' | 'handler'; text: string }[];
    /** The bookbinder's note on the screen, once the stranger's session shows up. */
    note: string[] | null;
    ledger: Transfer[];
    sessions: { pid: string; user: string; ext: string; since: string }[] | null;
    solved: boolean;
  } | null;
  board: { claims: { id: string; text: string }[]; evidence: Evidence[]; solved: Record<string, string> | null } | null;
  vault: { riddle: string[]; open: boolean } | null;
  ending: { to: 'director' | 'late'; lines: string[] } | null;
}

export type BlackVaultAction =
  | { type: 'cipher'; word: string }
  | { type: 'collate'; order: string[] }
  | { type: 'pickBook'; bookId: string }
  | { type: 'unlock'; word: string }
  | { type: 'tags'; owners: Record<string, Owner> }
  | { type: 'pin'; pin: string }
  | { type: 't9'; word: string }
  | { type: 'tap'; word: string }
  | { type: 'timeline'; order: string[] }
  | { type: 'cassette'; id: string }
  | { type: 'splice'; order: string[] }
  | { type: 'deck'; speed: number; reversed: boolean; hiss: number }
  | { type: 'number'; number: string }
  | { type: 'pickup'; page: number; path: string }
  | { type: 'door'; code: string }
  | { type: 'power'; presses: boolean[] }
  | { type: 'login'; password: string }
  | { type: 'flag'; reference: string }
  | { type: 'kill'; pid: string }
  | { type: 'board'; links: Record<string, string> }
  | { type: 'vault'; code: string }
  | { type: 'send'; to: 'handler' | 'director' }
  /** Do what the Handler says during the trace: shut the computer down. */
  | { type: 'obey' };
