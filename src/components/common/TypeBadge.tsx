import { Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Beyblade } from '@/types/beyblade';

const types = {
  Attack: { icon: Swords, color: 'bg-mellow-red/20 text-mellow-red' },
  Defense: { icon: Shield, color: 'bg-mellow-blue/20 text-mellow-blue' },
  Stamina: { icon: Zap, color: 'bg-mellow-green/20 text-mellow-green' },
  Balance: { icon: Sparkles, color: 'bg-mellow-magenta/20 text-mellow-magenta' },
};

export function TypeBadge({ type }: { type: Beyblade['type'] }) {
  const { icon: Icon, color } = types[type];
  return (
    <Badge className={color} role="img" aria-label={type} title={type}>
      <Icon className="size-3.5 text-current" aria-hidden="true" />
    </Badge>
  );
}
