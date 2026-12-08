// Types shared by the server and client halves of The Last Train. Types only: no data, no answers.

/** What a solved stage reveals, sent only once the team has solved it. */
export interface Reveal {
  title: string;
  text: string;
}

export interface Key { no: string; label: string; cuts: number[] }
export interface MedRow { id: string; field: string; file: string; body: string }
export interface Frame { no: number; caption: string; tattoo?: boolean }
export interface ServiceRecord { no: string; name: string; branch: string; unit: string; cls: string; mark: string }
export interface Ferry { from: string; to: string; at: string }
export interface Road { a: string; b: string; km: number }
export interface Clue { clue: string; len: number; mark: number }

/** Evidence the server sends only for the stage the team has reached. */
export interface Evidence {
  /** Stage 1: the Lanoxin bottle. */
  bottle?: { label: string[]; left: number };
  /** Stage 2: the wax impression and the keys found on the train. */
  keys?: { impression: number[]; keys: Key[] };
  /** Stage 3: which contradictions the team has pinned so far. */
  pinned?: string[];
  /** Stage 5: Fouad's medical file against the body sheet. */
  med?: MedRow[];
  /** Stage 6: Hossam's negatives. */
  film?: { frames: Frame[]; tattoo: string };
  /** Stage 7: navy and army service records. */
  records?: ServiceRecord[];
  /** Stage 9: the Asyut Morse tape, letters split by spaces and words by " / ". */
  morse?: string;
  /** Stage 10: road map and ferry table. */
  roads?: { start: string; leave: string; speed: number; roads: Road[]; ferries: Ferry[] };
  /** Stage 11: Rushdi's crossword. */
  crossword?: Clue[];
}

export interface TrainView {
  /** 0-based stage; 12 means the case is solved. */
  step: number;
  /** One reveal per solved stage, in order. */
  reveals: Reveal[];
  evidence: Evidence;
  /** Set when the run is over: this team solved it, or another team got there first. */
  ending: 'solved' | 'late' | null;
}

export type TrainAction =
  | { type: 'pills'; value: string }
  | { type: 'key'; value: string }
  | { type: 'pin'; subject: string; t: number }
  | { type: 'watch'; mins: number }
  | { type: 'med'; ids: string[] }
  | { type: 'tattoo'; value: string }
  | { type: 'record'; value: string }
  | { type: 'km'; value: string }
  | { type: 'morse'; value: string }
  | { type: 'ferry'; port: string; time: string }
  | { type: 'crossword'; value: string }
  | { type: 'call'; name: string; port: string; time: string };
