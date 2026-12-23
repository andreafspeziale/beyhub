import type { Beyblade, TotalStats } from '@/types/beyblade';

export function calculateTotalStats({
  blade,
  ratchet,
  bit,
}: Pick<Beyblade, 'blade' | 'ratchet' | 'bit'>): TotalStats {
  return {
    attack: blade.attack + ratchet.attack + bit.attack,
    defense: blade.defense + ratchet.defense + bit.defense,
    stamina: blade.stamina + ratchet.stamina + bit.stamina,
  };
}

function weightedScore(beyblade: Beyblade) {
  const { attack, defense, stamina } = calculateTotalStats(beyblade);
  return (
    attack * 0.35 +
    defense * 0.3 +
    stamina * 0.25 +
    beyblade.bit.dash * 0.05 +
    beyblade.bit.burst * 0.05
  );
}

export function calculateWinProbability(beybladeA: Beyblade, beybladeB: Beyblade): number {
  const a = weightedScore(beybladeA);
  const total = a + weightedScore(beybladeB);
  if (total === 0) {
    return 50;
  }

  // The estimate never promises a certain win or loss.
  return Math.max(5, Math.min(95, Math.round((a / total) * 100)));
}
