// Browser-only: card artwork per scenario id. Kept apart from index.ts so the server never imports images.
import blackVault from '@bv/scenario-black-vault/cover';
import case02 from './assets/case-02.jpg';
import case03 from './assets/case-03.jpg';

export const covers: Record<string, string> = {
  'black-vault': blackVault,
  'case-02': case02,
  'case-03': case03,
};
