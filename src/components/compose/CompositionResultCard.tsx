import { ArrowRight } from 'lucide-react';
import { StatBars, StatGrid } from '@/components/common/Stats';
import { TypeBadge } from '@/components/common/TypeBadge';
import { Card, CardContent } from '@/components/ui/card';
import { PARTS } from '@/constants/beyblade.constants';
import { STRATEGY_LABELS } from '@/constants/strategy.constants';
import { cn } from '@/lib/utils';
import type { CompositionResult } from '@/types/beyblade';

export function CompositionResultCard({ result }: { result: CompositionResult }) {
  const label = STRATEGY_LABELS[result.strategy];
  return (
    <Card className="w-full h-full">
      <CardContent className="p-4 space-y-4">
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold">Best Composition</h3>
          <div className="flex items-center justify-center gap-1.5">
            <span aria-hidden="true" className="inline-flex">
              <TypeBadge type={label} />
            </span>
            <span className="text-sm text-muted-foreground">{label}</span>
          </div>
        </div>
        <div className="space-y-3">
          {PARTS.map(({ key, label, icon: Icon, color }) => {
            const part = result[key];
            return (
              <div key={key} className="p-3 rounded-lg bg-muted/50 space-y-2">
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
        <div className="pt-4 border-t space-y-3">
          <h4 className="font-semibold text-center">Combined Stats</h4>
          <StatBars stats={result.totalStats} maxValue={300} />
        </div>
      </CardContent>
    </Card>
  );
}

export function CompositionResultPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="w-full h-full rounded-lg border-2 border-dashed border-muted-foreground/30 bg-transparent"
    >
      <div className="p-4 space-y-4 h-full flex flex-col">
        {/* Header - matches title + badges row */}
        <div className="text-center space-y-2">
          <div className="h-7 w-28 mx-auto rounded bg-muted-foreground/10" />
          <div className="h-5 w-20 mx-auto rounded-full bg-muted-foreground/10" />
        </div>

        {/* Content area - expands to fill available space */}
        <div className="flex-1 min-h-48 rounded bg-muted-foreground/5 p-4 flex flex-col justify-center space-y-3">
          {PARTS.map(({ key, icon: Icon }) => (
            <div key={key} className="flex items-center gap-3">
              <Icon className="size-5 text-muted-foreground/30" />
              <div className="h-4 flex-1 rounded bg-muted-foreground/10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
