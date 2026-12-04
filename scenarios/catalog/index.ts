import type { ScenarioMeta } from '@bv/engine';
import { meta as blackVault } from '@bv/scenario-black-vault/meta';

/**
 * The single list of scenarios the platform knows about, in display order.
 * To add a scenario: create scenarios/<id>/ with a meta.ts, then add it here.
 * Coming-soon entries are metadata only: they have no game module and can never start a room.
 */
const comingSoon = (id: string, title: string, tagline: string, facts: string[]): ScenarioMeta => ({
  id,
  status: 'coming_soon',
  title,
  tagline,
  facts,
  chapterCount: 0,
  teams: { min: 0, max: 0 },
  teamSlots: [],
});

export const catalog: ScenarioMeta[] = [
  blackVault,
  comingSoon('case-02', 'CASE 02', 'جريمة في بيت مقفول من جوه، وكل اللي كانوا فيه عندهم سبب.', ['تحقيق جنائي']),
  comingSoon('case-03', 'CASE 03', 'مكتبة قديمة، ومخطوطة ناقصة صفحة واحدة.', ['لغز تاريخي']),
];

export function findScenario(id: string): ScenarioMeta | undefined {
  return catalog.find((s) => s.id === id);
}
