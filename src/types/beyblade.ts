import type { z } from 'zod';
import type { BeybladeSchema } from '@/schemas/beyblade.schema';

export type Beyblade = z.infer<typeof BeybladeSchema>;
export type TotalStats = Beyblade['blade'];
export type CompositionStrategy = 'balanced' | keyof TotalStats;

interface SelectedPart<Stats> {
  name: string;
  stats: Stats;
  fromBeybladeId: string;
  fromBeybladeName: string;
}

export interface CompositionResult {
  blade: SelectedPart<Beyblade['blade']>;
  ratchet: SelectedPart<Beyblade['ratchet']>;
  bit: SelectedPart<Beyblade['bit']>;
  totalStats: TotalStats;
  strategy: CompositionStrategy;
}
