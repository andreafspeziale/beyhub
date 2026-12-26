import { BeybladeHeader } from '@/components/common/BeybladeHeader';
import { BeybladePreview } from '@/components/preview/BeybladePreview';
import { Card, CardContent } from '@/components/ui/card';
import type { Beyblade } from '@/types/beyblade';

interface SelectableBeybladeCardProps {
  beyblade: Beyblade;
  onRemove: (id: string) => void;
}

export function SelectableBeybladeCard({ beyblade, onRemove }: SelectableBeybladeCardProps) {
  return (
    <Card className="w-full min-w-0 group relative transition-shadow hover:shadow-lg">
      <CardContent className="p-4 space-y-4">
        <BeybladeHeader beyblade={beyblade} onRemove={onRemove} />
        <BeybladePreview beyblade={beyblade} placement="compose" />
      </CardContent>
    </Card>
  );
}
