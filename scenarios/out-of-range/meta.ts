import type { ScenarioMeta } from '@bv/engine';

/** Public metadata. Safe for every client. Story: design/out-of-range/story.md */
export const meta: ScenarioMeta = {
  id: 'out-of-range',
  status: 'available',
  title: 'خارج التغطية',
  tagline: 'سانت كاترين، ديسمبر ٢٠٢٦. طالبة ودليل مارجعوش من الجبل، وحساب مجهول بيطلب فدية. الطيارة بتقوم أول ما النور يطلع.',
  facts: ['بحث وإنقاذ', 'من 2 لـ 6 فرق', 'جهاز واحد لكل فريق'],
  chapterCount: 6,
  messenger: 'phone',
  teams: { min: 2, max: 6 },
  teamSlots: [
    { name: 'دورية الطور', color: '#ff7a1a' },
    { name: 'دورية دهب', color: '#38c3d6' },
    { name: 'دورية نويبع', color: '#a6d63a' },
    { name: 'دورية شرم', color: '#ff5d8f' },
    { name: 'دورية أبو زنيمة', color: '#ffd23f' },
    { name: 'دورية رأس سدر', color: '#a98bff' },
  ],
};
