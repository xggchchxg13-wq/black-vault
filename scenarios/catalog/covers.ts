// Browser-only: card artwork per scenario id. Kept apart from index.ts so the server never imports images.
import blackVault from '@bv/scenario-black-vault/cover';
import lastTrain from '@bv/scenario-last-train/cover';
import case03 from './assets/case-03.jpg';

export const covers: Record<string, string> = {
  'black-vault': blackVault,
  'last-train': lastTrain,
  'case-03': case03,
};
