import { useState } from 'react';
import { BeybladeSearch } from '@/components/common/BeybladeSearch';
import { ComposeCardPlaceholder } from '@/components/compose/ComposeCardPlaceholder';
import { CompositionResultCard } from '@/components/compose/CompositionResultCard';
import { SelectableBeybladeCard } from '@/components/compose/SelectableBeybladeCard';
import { StrategySelector } from '@/components/compose/StrategySelector';
import type { Beyblade, CompositionStrategy } from '@/types/beyblade';
import { calculateOptimalComposition } from '@/utils/composition';
import { useCatalogue } from './Catalogue';

export function ComposePage() {
  const beyblades = useCatalogue();
  const [selected, setSelected] = useState<Beyblade[]>([]);
  const [strategy, setStrategy] = useState<CompositionStrategy>('balanced');
  const result = calculateOptimalComposition(selected, strategy);
  const remaining = beyblades.length - selected.length;

  function add(beyblade: Beyblade) {
    setSelected((items) =>
      items.some((item) => item.id === beyblade.id) ? items : [...items, beyblade],
    );
  }

  function remove(id: string) {
    setSelected((items) => items.filter((b) => b.id !== id));
  }

  return (
    <div className="flex flex-col items-center gap-3 sm:gap-6 max-sm:[&_[data-slot=card]]:py-0 max-sm:[&_h3]:text-base/7">
      <StrategySelector strategy={strategy} onStrategyChange={setStrategy} />
      {/* Leave space for the header, strategy picker, card padding, search and footer. */}
      <div className="grid w-full max-w-[75rem] grid-cols-1 items-start gap-4 [--preview-height:clamp(10.5rem,100svh_-_34.5rem,16rem)] md:grid-cols-2 lg:grid-cols-3">
        <div className="grid grid-cols-1 items-start gap-4 lg:col-span-2 lg:grid-cols-2">
          {selected.map((beyblade) => (
            <SelectableBeybladeCard key={beyblade.id} beyblade={beyblade} onRemove={remove} />
          ))}
          {remaining > 0 && (
            <div className="flex flex-col gap-2 sm:gap-4">
              <ComposeCardPlaceholder />
              <BeybladeSearch
                beyblades={beyblades}
                excludeIds={selected.map((b) => b.id)}
                onSelect={add}
              />
            </div>
          )}
          {remaining > 1 && selected.length % 2 === 0 && (
            <div className="hidden lg:block">
              <ComposeCardPlaceholder />
            </div>
          )}
        </div>
        {result ? (
          <CompositionResultCard result={result} selected={selected} />
        ) : (
          <div className="hidden md:block">
            <ComposeCardPlaceholder result />
          </div>
        )}
      </div>
    </div>
  );
}
