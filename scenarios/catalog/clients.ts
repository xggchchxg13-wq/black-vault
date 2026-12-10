// Browser-only: each scenario's game UI, loaded only when that scenario is actually played.
import { lazy, type ComponentType } from 'react';
import type { ScenarioClientProps } from '@bv/engine';

export const clients: Record<string, ComponentType<ScenarioClientProps>> = {
  'black-vault': lazy(() => import('@bv/scenario-black-vault/client')),
  'last-train': lazy(() => import('@bv/scenario-last-train/client')),
  'golden-face': lazy(() => import('@bv/scenario-golden-face/client')),
  'out-of-range': lazy(() => import('@bv/scenario-out-of-range/client')),
  'perfumers-will': lazy(() => import('@bv/scenario-perfumers-will/client')),
};
