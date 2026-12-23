import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Beyblade } from '@/types/beyblade';
import { TypeBadge } from './TypeBadge';

interface BeybladeHeaderProps {
  beyblade: Beyblade;
  onRemove: (id: string) => void;
}

export function BeybladeHeader({ beyblade, onRemove }: BeybladeHeaderProps) {
  return (
    <div className="text-center">
      <button
        type="button"
        onClick={() => onRemove(beyblade.id)}
        className="absolute top-3 right-3 z-10 cursor-pointer rounded-full bg-destructive/80 p-1.5 text-destructive-foreground shadow-lg transition-all hover:scale-110 hover:bg-destructive focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus:opacity-100"
        aria-label={`Remove ${beyblade.name}`}
      >
        <X className="size-4" />
      </button>
      <h3 className="text-lg font-semibold wrap-anywhere">{beyblade.name}</h3>
      <div className="mt-2 flex flex-wrap justify-center gap-1">
        <TypeBadge type={beyblade.type} />
        <Badge variant="outline" className="max-w-full whitespace-normal wrap-anywhere">
          {beyblade.bladeName}
        </Badge>
        <Badge variant="outline">{beyblade.ratchetName}</Badge>
        <Badge variant="outline">{beyblade.bitName}</Badge>
      </div>
    </div>
  );
}
