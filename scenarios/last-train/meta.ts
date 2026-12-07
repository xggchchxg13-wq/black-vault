import type { ScenarioMeta } from '@bv/engine';

/** Public metadata. Safe for every client. Story: STORIES/TRAIN-full-story.md */
export const meta: ScenarioMeta = {
  id: 'last-train',
  status: 'available',
  title: 'القطار الأخير',
  tagline: 'قطر النوم، ليلة ١١ مارس ١٩٩٨. مهندس اختفى من كابينته في نص الليل.',
  facts: ['تحقيق وغموض', 'من 2 لـ 6 فرق', 'جهاز واحد لكل فريق'],
  chapterCount: 9,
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
