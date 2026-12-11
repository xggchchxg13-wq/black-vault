/**
 * Contract between the central engine and a scenario's own logic.
 * The server half holds all secrets; the client half only renders views and sends intents.
 */

export interface PagerMessage {
  id: number;
  /** Elapsed game time when it arrived. */
  atMs: number;
  from: 'archive' | 'hint';
  text: string;
}

export interface ActionOutcome {
  correct: boolean;
  /** Short in-fiction feedback shown to the team. */
  note?: string;
  /** Set when this action cleared a chapter. */
  chapterCompleted?: boolean;
  /** Added to the team's finish time if this action finishes the scenario. */
  penaltyMs?: number;
  /** Lock one in-story device for a while (game time). Locks on the same device add up. */
  lock?: { device: string; label: string; ms: number };
  /** The team is out of the game: its run ends here and it cannot win. */
  lost?: boolean;
  /** Story messages to deliver to this team's pager. */
  pager?: string[];
}

export interface TeamProgress {
  /** Stable id of the current step; the engine uses changes to reset the per-step timer and counters. */
  stepId: string;
  /** What the host sees for this team. */
  label: string;
  /** Prepared hints for the current step, mildest first. Host-only. */
  hints: string[];
}

export interface StepAnswer {
  /** Same id `progress` reports while the team is on this step. */
  stepId: string;
  label: string;
  text: string;
}

/** `S` must be JSON-serializable: the engine persists it so a server restart loses nothing. */
export interface ScenarioServer<S = unknown> {
  id: string;
  /** Story messages delivered when the game starts. */
  openingPager: string[];
  /** Build one team's secret state. Different `teamIndex` values must produce different answers. */
  createTeam(ctx: { teamIndex: number; seed: number }): S;
  /** Only what this team has unlocked. Never include answers. */
  view(state: S): unknown;
  /** Validate an untrusted action and mutate state. */
  act(state: S, action: unknown): ActionOutcome;
  progress(state: S): TeamProgress;
  /** Host-only answer key for this team, one entry per step, in play order. */
  answers?(state: S): StepAnswer[];
  /** Another team won: end this unfinished team's run with the scenario's time-up ending. */
  timeUp?(state: S): void;
  /** Which in-story device an action uses, so a locked device can refuse it. */
  deviceOf?(action: unknown): string | null;
}

/** What a team device receives, privately. */
export interface TeamPrivate {
  view: unknown;
  pager: PagerMessage[];
}

/** Host-only live detail per team. */
export interface TeamMonitor {
  teamId: string;
  label: string;
  hints: string[];
  stepId: string;
  answers: StepAnswer[];
  /** Elapsed game time when the current step began. */
  stepSinceMs: number;
  wrongOnStep: number;
  pager: PagerMessage[];
}

/** Props every scenario's client module receives from the platform. */
export interface ScenarioClientProps {
  view: unknown;
  send: (action: unknown) => Promise<ActionOutcome | null>;
}
