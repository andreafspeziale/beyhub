import { BeybladeHeader } from '@/components/common/BeybladeHeader';
import { BeybladeImage } from '@/components/common/BeybladeImage';
import { Card, CardContent } from '@/components/ui/card';
import type { Beyblade } from '@/types/beyblade';

interface SelectableBeybladeCardProps {
  beyblade: Beyblade;
  onRemove: (id: string) => void;
}

export function SelectableBeybladeCard({ beyblade, onRemove }: SelectableBeybladeCardProps) {
  return (
    <Card className="w-full h-full min-w-0 group relative transition-shadow hover:shadow-lg">
      <CardContent className="p-4 space-y-4 flex-1 flex flex-col">
        <BeybladeHeader beyblade={beyblade} onRemove={onRemove} />
        <div className="flex flex-1 items-center">
          <BeybladeImage beyblade={beyblade} />
        </div>
      </CardContent>
    </Card>
  );
}

export function SelectableBeybladeCardPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="h-full rounded-lg border-2 border-dashed border-muted-foreground/30 p-4 flex flex-col gap-4"
    >
      <div className="space-y-2">
        <div className="h-7 w-40 mx-auto rounded bg-muted-foreground/10" />
        <div className="flex justify-center gap-1">
          <div className="h-5 w-6 rounded-full bg-muted-foreground/10" />
          <div className="h-5 w-16 rounded-full bg-muted-foreground/10" />
          <div className="h-5 w-12 rounded-full bg-muted-foreground/10" />
          <div className="h-5 w-8 rounded-full bg-muted-foreground/10" />
        </div>
      </div>
      <div className="flex-1 min-h-60 rounded bg-muted-foreground/10" />
    </div>
  );
}
