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
  /** TEMPORARY (solo test mode): the correct next action, or null if the step cannot be skipped. */
  autoSolve?(state: S): unknown;
  /** TEMPORARY (solo test mode): the current step's solution in words. */
  soloAnswer?(state: S): string[];
}

/** What a team device receives, privately. */
export interface TeamPrivate {
  view: unknown;
  pager: PagerMessage[];
  /** TEMPORARY: only ever filled in a solo test room. */
  solution?: string[];
}

/** Host-only live detail per team. */
export interface TeamMonitor {
  teamId: string;
  label: string;
  hints: string[];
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
