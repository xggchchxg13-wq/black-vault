import type { ScenarioMeta } from '@bv/engine';

/** Public metadata. Safe for every client. Story: design/golden-face/story.md */
export const meta: ScenarioMeta = {
  id: 'golden-face',
  status: 'available',
  title: 'الوجه الذهبي',
  tagline: 'الأقصر، يناير ١٩٢٤. مفتش الآثار في قاع البير، والقناع في صندوقه متشمّع. والمركب بيقوم الضهر.',
  facts: ['تحقيق آثار', 'من 2 لـ 6 فرق', 'جهاز واحد لكل فريق'],
  messenger: 'telegram',
  chapterCount: 7,
  teams: { min: 2, max: 6 },
  teamSlots: [
    { name: 'بعثة قنا', color: '#1f5d8c' },
    { name: 'بعثة إسنا', color: '#a8432a' },
    { name: 'بعثة أرمنت', color: '#4f7a3a' },
    { name: 'بعثة قفط', color: '#7a4e9a' },
    { name: 'بعثة إدفو', color: '#b07a14' },
    { name: 'بعثة دندرة', color: '#2a7f7a' },
  ],
};
