// Types shared by the Out of Range client and server. Types only: no answers, no data.

export interface Reveal {
  title: string;
  text: string;
}

/** One photo, described by what is in it (drawn by the client). */
export interface Scene {
  /** Skyline: which of four ridge shapes is behind her. */
  ridge: 0 | 1 | 2 | 3;
  scarf: 'plain' | 'stripes' | 'dots';
  /** What she holds up: a rock sample, the hammer, or nothing. */
  hand: 'rock' | 'hammer' | 'none';
  /** A cairn (stacked stones) beside her, or not. */
  cairn: boolean;
}

export interface Post {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  likes: number;
  caption: string;
  scene: Scene;
}

export interface Tower {
  id: 'T1' | 'T2' | 'T3';
  name: string;
  /** km from the map's south-west corner */
  x: number;
  y: number;
  /** timing advance at the last ping */
  ta: number;
}

export interface Wave {
  /** recording start, seconds after 17:00:00 */
  startOffset: number;
  length: number;
  /** envelope samples, 20 per second, 0..1 */
  env: number[];
  /** sound events for the player (seconds into the recording) */
  events: { at: number; kind: 'bell' | 'echo' | 'voice' }[];
  transcript: { at: number; text: string }[];
}

export interface SmsCell {
  /** tens digits of the grid reference: the 1 km square */
  e: number;
  n: number;
  chk: number;
  /** the wadi through the square, in metres from the square's south-west corner */
  wadi: [number, number][];
  /** spot heights and cliffs inside the square, for reading */
  cliffs: [number, number][][];
}

export interface Star {
  id: string;
  x: number;
  y: number;
  mag: number;
  /** only bright stars can be picked */
  pick: boolean;
}

export interface Sky {
  stars: Star[];
  /** the seven stars of the Plough, in order from the handle's tip to the bowl's pointers (Merak, Dubhe last) */
  plough: [number, number][];
  ridge: [number, number][];
}

export interface Zone {
  id: 'A' | 'B' | 'C' | 'D';
  /** metres from the cave, east and north */
  x: number;
  y: number;
}

export interface Landing {
  /** the ridge line, in metres from the cave */
  ridge: [number, number][];
  /** contour lines: each is a closed or open polyline, metres */
  contours: [number, number][][];
  zones: Zone[];
  /** which side of the ridge the cave mouth opens to, as worked out from the sky photo: a reveal, not a clue */
  caveOpens: 'north' | 'south';
}

export interface Evidence {
  ransom?: { scene: Scene; handle: string; posted: string; text: string; archive: Post[] };
  towers?: { towers: Tower[]; taMetres: number; monastery: [number, number] };
  bell?: Wave & { monastery: [number, number] };
  sms?: SmsCell & { raw: string };
  sky?: Sky;
  landing?: Landing;
}

export interface RangeView {
  step: number;
  reveals: Reveal[];
  evidence: Evidence;
  wrong: number;
  /** wrong helicopter dispatches so far (three ends the run) */
  misdispatch: number;
  ending: 'rescued' | 'late' | 'lost' | null;
}

export type RangeAction =
  | { type: 'ransom'; post: string }
  | { type: 'tower'; cell: string }
  | { type: 'bell'; metres: number }
  | { type: 'sms'; e: number; n: number }
  | { type: 'sky'; star: string }
  | { type: 'dispatch'; zone: string };
