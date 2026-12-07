import type { ScenarioMeta } from '@bv/engine';

/** Public metadata. Safe for every client. Story bible: design/black-vault/story.md */
export const meta: ScenarioMeta = {
  id: 'black-vault',
  status: 'available',
  title: 'BLACK VAULT',
  tagline: 'القاهرة، خريف 1995. عميل اختفى، وخزنة لازم تتفتح قبل الفجر.',
  facts: ['تجسس وخيانة', 'من 2 لـ 6 فرق', 'جهاز واحد لكل فريق'],
  chapterCount: 7,
  teams: { min: 2, max: 6 },
  teamSlots: [
    { name: 'خلية ألف', color: '#c9a46a' },
    { name: 'خلية باء', color: '#7fa7a3' },
    { name: 'خلية جيم', color: '#b5654b' },
    { name: 'خلية دال', color: '#9a93c4' },
    { name: 'خلية هاء', color: '#8fae6b' },
    { name: 'خلية واو', color: '#c98aa0' },
  ],
};
