// Types shared by the server and the client of The Perfumer's Will. No values, no answers.

export interface Reveal {
  title: string;
  text: string;
}

/** Yannis's private alphabet: one Greek letter for each Arabic letter. */
export type Chart = [greek: string, arabic: string][];

export interface Ticket {
  id: string;
  year: number;
  day: number;
  month: number;
  station: number;
}

/** One pin on the music box cylinder: column (time), tooth (1–8), bent pins do not sound. */
export interface Pin {
  col: number;
  tooth: number;
  bent: boolean;
}

export interface Claim {
  no: number;
  /** What anyone can read. */
  text: string;
  /** Written in lemon juice: shows only where the lamp warms the paper. Empty if there is none. */
  ink: string;
}

export interface Evidence {
  note?: { greek: string; chart: Chart; shelf: string[] };
  formula?: { essences: string[]; summer: number[]; rule: string; drops: number; batchDate: string };
  tickets?: { tickets: Ticket[]; stations: string[] };
  musicbox?: { cols: number; notch: number; pins: Pin[]; lid: string };
  claims?: { claims: Claim[] };
  label?: { chart: Chart; people: { id: string; name: string }[] };
}

export interface WillView {
  step: number;
  reveals: Reveal[];
  evidence: Evidence;
  wrong: number;
  ending: 'heir' | 'late' | null;
}

export type WillAction =
  | { type: 'bottle'; essence: string }
  | { type: 'formula'; drops: number[] }
  | { type: 'ticket'; station: number; day: number; month: number }
  | { type: 'musicbox'; number: string }
  | { type: 'claim'; no: number }
  | { type: 'label'; letters: string[]; heir: string };
