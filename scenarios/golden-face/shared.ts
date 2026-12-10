// Types shared by the server and client halves of The Golden Face. Types only: no data, no answers.

export interface Reveal {
  title: string;
  text: string;
}

/** One line of the Antiquities Service codebook page. */
export interface CodeEntry {
  id: string;
  code: string;
  meaning: string;
}

/** Parts of the mask a team can point at on the light table. `l`/`r` are the viewer's left and right. */
export type MaskRegion =
  | 'brow-l' | 'brow-r' | 'eye-l' | 'eye-r' | 'cheek-l' | 'cheek-r'
  | 'lappet-l' | 'lappet-r' | 'collar-l' | 'collar-r' | 'lips' | 'beard' | 'band';

/** A mark of age on the mask, drawn in one region. */
export interface MaskMark {
  kind: 'crack' | 'chip' | 'bead' | 'stripe' | 'dent';
  region: MaskRegion;
}

export interface CrateItem {
  name: string;
  count: number;
}

export interface Crate {
  no: number;
  label: string;
  big: boolean;
  items: CrateItem[];
  declared: number;
  weighed: number;
  note?: string;
}

export interface UnitWeight {
  name: string;
  kg: number;
}

export interface Boot {
  who: PersonId;
  sole: 'hob' | 'star' | 'heel' | 'slipper' | 'bare';
  cm: number;
}

export interface Track {
  id: 'a' | 'b' | 'c';
  sole: Boot['sole'];
  inches: string;
  /** How the track runs, as Evelyn noted it. */
  note: string;
}

export type PersonId = 'hartley' | 'marcel' | 'evelyn' | 'hassan' | 'reis' | 'younis' | 'bekheet';

export interface Errand {
  /** "12-21" style month-day, Gregorian. */
  day: string;
  text: string;
}

export interface ShadowRow {
  time: string;
  metres: number;
}

/** Evidence the server sends only for the chapter the team has reached. */
export interface Evidence {
  telegram?: { words: string[]; book: CodeEntry[] };
  lightTable?: { plate: number; marks: MaskMark[]; replica: MaskMark[]; band: string };
  crates?: { units: UnitWeight[]; crates: Crate[]; maskKg: number };
  tracks?: { tracks: Track[]; boots: Boot[] };
  receipt?: { coptic: string; errands: Errand[] };
  shadow?: { tip: [number, number]; table: ShadowRow[] };
  report?: { people: PersonId[] };
}

export interface GoldenView {
  /** 0-based chapter; 7 means the case is closed. */
  step: number;
  reveals: Reveal[];
  evidence: Evidence;
  /** Wrong answers on the current chapter, so the device can warn before a lock. */
  wrong: number;
  ending: 'solved' | 'late' | null;
}

export type GoldenAction =
  | { type: 'telegram'; ids: string[] }
  | { type: 'mirror'; regions: MaskRegion[] }
  | { type: 'crate'; no: number }
  | { type: 'tracks'; a: PersonId; b: PersonId; c: PersonId }
  | { type: 'receipt'; day: number; month: 12 | 1 }
  | { type: 'shadow'; time: string }
  | { type: 'report'; culprit: PersonId; crate: number; time: string; hid: PersonId };
