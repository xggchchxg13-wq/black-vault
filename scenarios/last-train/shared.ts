// Types shared by the server and client halves of The Last Train. Types only: no data, no answers.

/** What a solved stage reveals, sent only once the team has solved it. */
export interface Reveal {
  title: string;
  text: string;
}

/** Evidence the server sends only for the stage the team has reached. */
export interface Evidence {
  /** Stage 4: the conductor's punched tickets. */
  tickets?: { name: string; berth: string; holes: string }[];
  /** Stage 5: what is said through the wall. */
  phrase?: string;
  /** Stage 6: the letter to Mona, one line per row. */
  letter?: string[];
  /** Stage 7: the telegram receipt. */
  receipt?: { stampOver: string; stampUnder: string; serialOver: string; serialUnder: string };
}

export interface TrainView {
  /** 0-based stage; 9 means the case is solved. */
  step: number;
  /** One reveal per solved stage, in order. */
  reveals: Reveal[];
  evidence: Evidence;
  /** Set when the run is over: this team solved it, or another team got there first. */
  ending: 'solved' | 'late' | null;
}

export type TrainAction =
  | { type: 'pin'; subject: string; t: number }
  | { type: 'watch'; mins: number }
  | { type: 'km'; value: string }
  | { type: 'tickets'; who: number; comp: number }
  | { type: 'give'; choice: number }
  | { type: 'letter'; value: string }
  | { type: 'telegram'; choice: number }
  | { type: 'board'; edges: [string, string][] }
  | { type: 'story'; answers: number[] };
