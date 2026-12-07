// SERVER ONLY: scenario logic per id. Only available scenarios appear here.
import type { ScenarioServer } from '@bv/engine';
import { blackVault } from '@bv/scenario-black-vault/server';
import { lastTrain } from '@bv/scenario-last-train/server';

export const serverModules: Record<string, ScenarioServer<any>> = {
  [blackVault.id]: blackVault,
  [lastTrain.id]: lastTrain,
};
