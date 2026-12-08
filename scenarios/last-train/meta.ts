import type { ScenarioMeta } from '@bv/engine';

/** Public metadata. Safe for every client. Story: design/last-train/story.md */
export const meta: ScenarioMeta = {
  id: 'last-train',
  status: 'available',
  title: 'القطار الأخير',
  tagline: 'قطر النوم، ليلة ١١ مارس ١٩٩٨. رجل أعمال مات في كابينته، ومحاسبه نزل من القطر في نص الغيط.',
  facts: ['تحقيق وغموض', 'من 2 لـ 6 فرق', 'جهاز واحد لكل فريق'],
  chapterCount: 12,
  teams: { min: 2, max: 6 },
  teamSlots: [
    { name: 'فرقة ألف', color: '#d2a862' },
    { name: 'فرقة باء', color: '#6fa8ff' },
    { name: 'فرقة جيم', color: '#e8607e' },
    { name: 'فرقة دال', color: '#4fd1c5' },
    { name: 'فرقة هاء', color: '#a58cff' },
    { name: 'فرقة واو', color: '#8fd19e' },
  ],
};
