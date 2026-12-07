/**
 * The contract every scenario module fulfils.
 *
 * A scenario is split in two so secrets never reach the browser:
 *  - `ScenarioMeta`  (this file)  — public, safe to ship to every client.
 *  - server module   (Phase 3)    — answers, validators, unlock graph. Server-only.
 *  - client module   (Phase 3)    — UI components, theme, art. Browser-only.
 */

export type ScenarioStatus = 'available' | 'coming_soon';

export interface TeamSlot {
  /** Display name for the team inside this scenario's fiction, e.g. "خلية ألف". */
  name: string;
  /** Team colour, used on the big screen and host panel. Any CSS colour. */
  color: string;
}

export interface ScenarioMeta {
  id: string;
  status: ScenarioStatus;
  /** Title as it appears in artwork (usually Latin, e.g. "BLACK VAULT"). */
  title: string;
  /** One-line hook in the platform language. */
  tagline: string;
  /** Short genre/setting facts shown on the card. */
  facts: string[];
  /** Number of chapters a team must clear. Drives progress bars. */
  chapterCount: number;
  /** Allowed team count range for a room. */
  teams: { min: number; max: number };
  /** Ordered team identities; a room with N teams uses the first N. */
  teamSlots: TeamSlot[];
  /**
   * Optional standalone single-device version, as a path from the repository root.
   * It never opens a room: the lobby card just links to it.
   */
  soloPath?: string;
}

export function isPlayable(meta: ScenarioMeta | undefined): meta is ScenarioMeta {
  return !!meta && meta.status === 'available';
}
