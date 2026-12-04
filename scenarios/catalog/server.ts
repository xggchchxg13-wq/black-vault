// SERVER ONLY: scenario logic per id. Only available scenarios appear here.
import type { ScenarioServer } from '@bv/engine';
import { blackVault } from '@bv/scenario-black-vault/server';

export const serverModules: Record<string, ScenarioServer<any>> = {
  [blackVault.id]: blackVault,
};
