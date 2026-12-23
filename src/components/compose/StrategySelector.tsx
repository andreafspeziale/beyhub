import { TypeBadge } from '@/components/common/TypeBadge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { STRATEGY_LABELS } from '@/constants/strategy.constants';
import type { CompositionStrategy } from '@/types/beyblade';

interface StrategySelectorProps {
  strategy: CompositionStrategy;
  onStrategyChange: (strategy: CompositionStrategy) => void;
}

export function StrategySelector({ strategy, onStrategyChange }: StrategySelectorProps) {
  return (
    <Tabs
      value={strategy}
      onValueChange={(value) => onStrategyChange(value as CompositionStrategy)}
    >
      <TabsList aria-label="Composition strategy" className="grid grid-cols-4 w-fit h-12 p-2">
        {Object.entries(STRATEGY_LABELS).map(([value, label]) => (
          <TabsTrigger
            key={value}
            value={value}
            aria-label={label}
            className="gap-1.5 px-3 cursor-pointer data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=inactive]:hover:bg-accent"
          >
            <TypeBadge type={label} />
            <span className="hidden sm:inline text-base">{label}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
