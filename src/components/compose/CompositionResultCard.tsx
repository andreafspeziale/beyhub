import { ArrowRight } from 'lucide-react';
import { CardDetails } from '@/components/common/CardDetails';
import { StatBars, StatGrid } from '@/components/common/Stats';
import { TypeBadge } from '@/components/common/TypeBadge';
import { CompositionPreview } from '@/components/preview/BeybladePreview';
import { Card, CardContent } from '@/components/ui/card';
import { PARTS } from '@/constants/beyblade.constants';
import { STRATEGY_LABELS } from '@/constants/strategy.constants';
import { cn } from '@/lib/utils';
import type { Beyblade, CompositionResult } from '@/types/beyblade';

interface CompositionResultCardProps {
  result: CompositionResult;
  selected: readonly Beyblade[];
}

export function CompositionResultCard({ result, selected }: CompositionResultCardProps) {
  const label = STRATEGY_LABELS[result.strategy];
  return (
    <Card className="w-full min-w-0">
      <CardContent className="p-4 space-y-4">
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold">Best Composition</h3>
          <div className="flex min-h-5.5 items-center justify-center gap-1.5">
            <span aria-hidden="true" className="inline-flex">
              <TypeBadge type={label} />
            </span>
            <span className="text-sm text-muted-foreground">{label}</span>
          </div>
        </div>
        <CompositionPreview result={result} selected={selected} />
        {/* With stats closed, the three panels align the result with two rows of cards. */}
        <div className="grid min-h-90 gap-3 md:min-h-[calc(var(--preview-height)+6.5rem)]">
          {PARTS.map(({ key, label, icon: Icon, color }) => {
            const part = result[key];
            return (
              <div
                key={key}
                className="flex flex-col justify-evenly rounded-lg bg-muted/50 px-3 py-1"
              >
                <div className="flex items-center gap-2">
                  <Icon className={cn('size-4 shrink-0', color)} />
                  <span className="font-medium text-sm">{label}</span>
                  <span className="text-sm text-muted-foreground">-</span>
                  <span className="font-semibold wrap-anywhere">{part.name}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ArrowRight className="size-3 shrink-0" />
                  <span className="wrap-anywhere">from {part.fromBeybladeName}</span>
                </div>
                <StatGrid stats={part.stats} />
              </div>
            );
          })}
        </div>
        <CardDetails label="Combined Stats">
          <StatBars stats={result.totalStats} maxValue={300} />
        </CardDetails>
      </CardContent>
    </Card>
  );
}
