import type { Beyblade, CompositionStrategy } from '@/types/beyblade';

export const STRATEGY_LABELS: Record<CompositionStrategy, Beyblade['type']> = {
  balanced: 'Balance',
  attack: 'Attack',
  defense: 'Defense',
  stamina: 'Stamina',
};
