import type {
  Beyblade,
  CompositionResult,
  CompositionStrategy,
  TotalStats,
} from '@/types/beyblade';
import { calculateTotalStats } from './calculations';

function score(stats: TotalStats, strategy: CompositionStrategy) {
  return strategy === 'balanced' ? stats.attack + stats.defense + stats.stamina : stats[strategy];
}

function scoreBit(bit: Beyblade['bit'], strategy: CompositionStrategy) {
  const base = score(bit, strategy);
  switch (strategy) {
    case 'attack':
      return base + bit.dash * 0.5;
    case 'defense':
      return base + bit.burst * 0.5;
    case 'balanced':
      return base + bit.dash * 0.3 + bit.burst * 0.3;
    case 'stamina':
      return base;
  }
}

function bestPart<K extends 'blade' | 'ratchet' | 'bit'>(
  beyblades: readonly Beyblade[],
  part: K,
  rank: (stats: Beyblade[K]) => number,
) {
  // A tie keeps the first selected source, even if its other stats differ.
  const source = beyblades.reduce((best, next) =>
    rank(next[part]) > rank(best[part]) ? next : best,
  );
  const nameKey = `${part}Name` as const;
  return {
    name: source[nameKey],
    stats: source[part],
    fromBeybladeId: source.id,
    fromBeybladeName: source.name,
  };
}

export function calculateOptimalComposition(
  beyblades: readonly Beyblade[],
  strategy: CompositionStrategy,
): CompositionResult | null {
  if (beyblades.length < 2) {
    return null;
  }

  const blade = bestPart(beyblades, 'blade', (stats) => score(stats, strategy));
  const ratchet = bestPart(beyblades, 'ratchet', (stats) => score(stats, strategy));
  const bit = bestPart(beyblades, 'bit', (stats) => scoreBit(stats, strategy));
  const totalStats = calculateTotalStats({
    blade: blade.stats,
    ratchet: ratchet.stats,
    bit: bit.stats,
  });
  return { blade, ratchet, bit, totalStats, strategy };
}
