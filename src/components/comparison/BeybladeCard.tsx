import { BeybladeHeader } from '@/components/common/BeybladeHeader';
import { CardDetails } from '@/components/common/CardDetails';
import { StatBars } from '@/components/common/Stats';
import { BeybladePreview } from '@/components/preview/BeybladePreview';
import { Card, CardContent } from '@/components/ui/card';
import { PARTS } from '@/constants/beyblade.constants';
import { cn } from '@/lib/utils';
import type { Beyblade } from '@/types/beyblade';
import { calculateTotalStats } from '@/utils/calculations';

interface BeybladeCardProps {
  side: 'left' | 'right';
  beyblade: Beyblade;
  opponent?: Beyblade;
  onRemove: () => void;
}

export function BeybladeCard({ side, beyblade, opponent, onRemove }: BeybladeCardProps) {
  return (
    <Card className="w-full min-w-0 group relative">
      <CardContent className="p-4 space-y-4">
        <BeybladeHeader beyblade={beyblade} onRemove={onRemove} />
        <BeybladePreview beyblade={beyblade} placement={side} />
        <StatBars
          stats={calculateTotalStats(beyblade)}
          comparison={opponent && calculateTotalStats(opponent)}
          maxValue={300}
        />
        <CardDetails label="Details">
          {PARTS.map(({ key, label, icon: Icon, color }) => (
            <div key={key} className="space-y-3">
              <h4 className="text-sm font-medium flex items-center gap-2 wrap-anywhere">
                <Icon className={cn('size-4 shrink-0', color)} />
                {label} - {beyblade[`${key}Name`]}
              </h4>
              <StatBars stats={beyblade[key]} comparison={opponent?.[key]} />
            </div>
          ))}
        </CardDetails>
      </CardContent>
    </Card>
  );
}

export function BeybladeCardPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="w-full rounded-lg border-2 border-dashed border-muted-foreground/30 bg-transparent"
    >
      <div className="p-4 space-y-4">
        {/* Title placeholder */}
        <div className="text-center space-y-2">
          <div className="h-6 w-48 mx-auto rounded bg-muted-foreground/10" />
          <div className="flex justify-center gap-1">
            <div className="h-5 w-16 rounded bg-muted-foreground/10" />
            <div className="h-5 w-20 rounded bg-muted-foreground/10" />
            <div className="h-5 w-12 rounded bg-muted-foreground/10" />
          </div>
        </div>
        {/* Preview placeholder */}
        <div className="h-48 w-full rounded bg-muted-foreground/10" />
        {/* Stats placeholder */}
        <div className="space-y-3">
          <div className="h-6 w-full rounded bg-muted-foreground/10" />
          <div className="h-6 w-full rounded bg-muted-foreground/10" />
          <div className="h-6 w-full rounded bg-muted-foreground/10" />
        </div>
        {/* Details placeholder */}
        <div className="h-8 w-full rounded bg-muted-foreground/10" />
      </div>
    </div>
  );
}
