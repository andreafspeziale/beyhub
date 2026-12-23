import { useState } from 'react';
import { BeybladeSearch } from '@/components/common/BeybladeSearch';
import {
  CompositionResultCard,
  CompositionResultPlaceholder,
} from '@/components/compose/CompositionResultCard';
import {
  SelectableBeybladeCard,
  SelectableBeybladeCardPlaceholder,
} from '@/components/compose/SelectableBeybladeCard';
import { StrategySelector } from '@/components/compose/StrategySelector';
import { cn } from '@/lib/utils';
import type { Beyblade, CompositionStrategy } from '@/types/beyblade';
import { calculateOptimalComposition } from '@/utils/composition';
import { useCatalogue } from './Catalogue';

export function ComposePage() {
  const beyblades = useCatalogue();
  const [selected, setSelected] = useState<Beyblade[]>([]);
  const [strategy, setStrategy] = useState<CompositionStrategy>('balanced');
  const result = calculateOptimalComposition(selected, strategy);
  // The search stays under the next slot. The third column is reserved for the result.
  const nextColumn = selected.length % 2 === 0 ? 'sm:col-start-1' : 'sm:col-start-2';

  function add(beyblade: Beyblade) {
    setSelected((items) =>
      items.some((item) => item.id === beyblade.id) ? items : [...items, beyblade],
    );
  }

  function remove(id: string) {
    setSelected((items) => items.filter((b) => b.id !== id));
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <StrategySelector strategy={strategy} onStrategyChange={setStrategy} />
      <div className="w-full max-w-6xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {selected.map((beyblade) => (
          <div key={beyblade.id} className="min-w-0 lg:odd:col-start-1">
            <SelectableBeybladeCard beyblade={beyblade} onRemove={remove} />
          </div>
        ))}
        <div className={nextColumn}>
          <SelectableBeybladeCardPlaceholder />
        </div>
        {selected.length === 0 && (
          <div className="hidden sm:block">
            <SelectableBeybladeCardPlaceholder />
          </div>
        )}
        <div className={nextColumn}>
          <BeybladeSearch
            beyblades={beyblades}
            excludeIds={selected.map((b) => b.id)}
            onSelect={add}
          />
        </div>
        <div
          className={cn(
            'sm:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1',
            result && 'lg:row-span-2',
          )}
        >
          {result ? <CompositionResultCard result={result} /> : <CompositionResultPlaceholder />}
        </div>
      </div>
    </div>
  );
}
