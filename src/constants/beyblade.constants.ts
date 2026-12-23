import { CircleDot, Disc3, Hexagon } from 'lucide-react';

export const PARTS = [
  { key: 'blade', label: 'Blade', icon: Disc3, color: 'text-mellow-blue' },
  { key: 'ratchet', label: 'Ratchet', icon: Hexagon, color: 'text-mellow-green' },
  { key: 'bit', label: 'Bit', icon: CircleDot, color: 'text-mellow-red' },
] as const;
