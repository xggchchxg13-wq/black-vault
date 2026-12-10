// Browser-only: card artwork per scenario id. Kept apart from index.ts so the server never imports images.
import blackVault from '@bv/scenario-black-vault/cover';
import lastTrain from '@bv/scenario-last-train/cover';
import goldenFace from '@bv/scenario-golden-face/cover';
import outOfRange from '@bv/scenario-out-of-range/cover';
import perfumersWill from '@bv/scenario-perfumers-will/cover';
import case03 from './assets/case-03.jpg';

export const covers: Record<string, string> = {
  'black-vault': blackVault,
  'last-train': lastTrain,
  'golden-face': goldenFace,
  'out-of-range': outOfRange,
  'perfumers-will': perfumersWill,
  'case-03': case03,
};
