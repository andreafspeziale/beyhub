import { useState } from 'react';
import { BeybladeSearch } from '@/components/common/BeybladeSearch';
import { BeybladeCard, BeybladeCardPlaceholder } from '@/components/comparison/BeybladeCard';
import { WinProbability, WinProbabilityPlaceholder } from '@/components/comparison/WinProbability';
import type { Beyblade } from '@/types/beyblade';
import { useCatalogue } from './Catalogue';

export function ComparePage() {
  const beyblades = useCatalogue();
  const [left, setLeft] = useState<Beyblade>();
  const [right, setRight] = useState<Beyblade>();

  // Fill the left slot first, including after removing it from an existing pair.
  const selected = left ?? right;
  const search = (
    <BeybladeSearch
      beyblades={beyblades}
      excludeIds={selected ? [selected.id] : []}
      onSelect={left ? setRight : setLeft}
    />
  );

  return (
    <div className="mx-auto w-full max-w-4xl grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-start">
      {left ? (
        <BeybladeCard
          side="left"
          beyblade={left}
          opponent={right}
          onRemove={() => setLeft(undefined)}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <BeybladeCardPlaceholder />
          {search}
        </div>
      )}
      <div className="order-last md:order-none flex justify-center">
        {left && right ? (
          <WinProbability beybladeA={left} beybladeB={right} />
        ) : (
          <WinProbabilityPlaceholder />
        )}
      </div>
      {right ? (
        <BeybladeCard
          side="right"
          beyblade={right}
          opponent={left}
          onRemove={() => setRight(undefined)}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <BeybladeCardPlaceholder />
          {left && search}
        </div>
      )}
    </div>
  );
}
