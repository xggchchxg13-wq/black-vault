import type { ScenarioMeta } from '@bv/engine';

/** Public metadata. Safe for every client. Story: design/perfumers-will/story.md */
export const meta: ScenarioMeta = {
  id: 'perfumers-will',
  status: 'available',
  title: 'وصية العطّار',
  tagline: 'إسكندرية، نوفمبر ١٩٥٦. عطّار العطارين اليوناني مات، والوصية سطر واحد: «المحل للّي يعرف اسمي». أربعة بيقولوا إنهم عارفينه.',
  facts: ['ورث وأسرار', 'من 2 لـ 6 فرق', 'جهاز واحد لكل فريق'],
  chapterCount: 6,
  teams: { min: 2, max: 6 },
  teamSlots: [
    { name: 'مكتب المنشية', color: '#e8735a' },
    { name: 'مكتب العطارين', color: '#2f8f83' },
    { name: 'مكتب الجمرك', color: '#c99a2e' },
    { name: 'مكتب محرم بك', color: '#5a6fc2' },
    { name: 'مكتب الإبراهيمية', color: '#b5527c' },
    { name: 'مكتب كرموز', color: '#6f8f3a' },
  ],
};
