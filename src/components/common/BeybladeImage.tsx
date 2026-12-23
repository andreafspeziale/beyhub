import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import type { Beyblade } from '@/types/beyblade';

export function BeybladeImage({ beyblade }: { beyblade: Beyblade }) {
  const { image, name } = beyblade;
  const [failedImage, setFailedImage] = useState<string>();

  if (image === failedImage) {
    return (
      <div
        role="img"
        aria-label={`Image unavailable for ${name}`}
        className="flex h-48 w-full items-center justify-center gap-2 text-muted-foreground"
      >
        <ImageOff aria-hidden="true" className="size-5" />
        Image unavailable
      </div>
    );
  }

  return (
    <img
      src={image}
      alt={name}
      className="h-48 w-full object-contain"
      loading="lazy"
      onError={() => setFailedImage(image)}
    />
  );
}
