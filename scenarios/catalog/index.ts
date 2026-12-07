import type { ScenarioMeta } from '@bv/engine';
import { meta as blackVault } from '@bv/scenario-black-vault/meta';
import { meta as lastTrain } from '@bv/scenario-last-train/meta';

/**
 * The single list of scenarios the platform knows about, in display order.
 * To add a scenario: create scenarios/<id>/ with a meta.ts, then add it here.
 * Coming-soon entries are metadata only: they have no game module and can never start a room.
 */
const comingSoon = (id: string, title: string): ScenarioMeta => ({
  id,
  status: 'coming_soon',
  title,
  tagline: '',
  facts: [],
  chapterCount: 0,
  teams: { min: 0, max: 0 },
  teamSlots: [],
});

export const catalog: ScenarioMeta[] = [
  blackVault,
  lastTrain,
  comingSoon('case-03', 'CASE 03'),
];

export function findScenario(id: string): ScenarioMeta | undefined {
  return catalog.find((s) => s.id === id);
}
