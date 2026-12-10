// SERVER ONLY: scenario logic per id. Only available scenarios appear here.
import type { ScenarioServer } from '@bv/engine';
import { blackVault } from '@bv/scenario-black-vault/server';
import { lastTrain } from '@bv/scenario-last-train/server';
import { goldenFace } from '@bv/scenario-golden-face/server';
import { outOfRange } from '@bv/scenario-out-of-range/server';
import { perfumersWill } from '@bv/scenario-perfumers-will/server';

export const serverModules: Record<string, ScenarioServer<any>> = {
  [blackVault.id]: blackVault,
  [lastTrain.id]: lastTrain,
  [goldenFace.id]: goldenFace,
  [outOfRange.id]: outOfRange,
  [perfumersWill.id]: perfumersWill,
};
