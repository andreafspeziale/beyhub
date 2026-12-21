import { RotateCcw, RotateCw, Square } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { ImageWithFallback } from '@/components/common/ImageWithFallback';
import { Button } from '@/components/ui/button';
import type { Beyblade } from '@/types/beyblade';
import type { mountBeybladePreview } from './mountBeybladePreview';
import './BeybladePreview.css';

type Preview = ReturnType<typeof mountBeybladePreview>;

export function BeybladePreview({ beyblade }: { beyblade: Beyblade }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const preview = useRef<Preview | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [spinning, setSpinning] = useState(false);
  const hint = useId();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    let active = true;

    function fallback() {
      preview.current?.dispose();
      preview.current = null;
      setStatus('unavailable');
    }
    canvas.addEventListener('webglcontextlost', fallback);
    void import('./mountBeybladePreview')
      .then(({ mountBeybladePreview: mount }) => {
        if (!active) {
          return;
        }
        preview.current = mount(canvas);
        setStatus('ready');
      })
      .catch(() => {
        if (active) {
          fallback();
        }
      });

    return () => {
      active = false;
      canvas.removeEventListener('webglcontextlost', fallback);
      preview.current?.dispose();
      preview.current = null;
    };
  }, []);

  const photo = (
    <ImageWithFallback
      src={beyblade.image}
      alt={beyblade.name}
      name={beyblade.name}
      className="h-48 w-full"
    />
  );
  if (status === 'unavailable') {
    return photo;
  }

  const ready = status === 'ready';
  return (
    <div className="w-full min-w-0">
      <div className="beyblade-preview-stage relative isolate h-52 overflow-hidden rounded-lg border sm:h-56">
        {!ready && <div className="absolute inset-0 grid place-items-center">{photo}</div>}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block size-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing"
          hidden={!ready}
          tabIndex={ready ? 0 : undefined}
          aria-label="Interactive 3D Beyblade prototype"
          aria-describedby={hint}
        />
        {ready && (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full border bg-background/80 px-2.5 py-1 text-[10px] font-semibold tracking-widest text-foreground uppercase">
            3D · Prototype
          </span>
        )}
      </div>
      {ready && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <p id={hint} className="text-xs text-muted-foreground">
            Fictional model · Drag or use arrow keys
          </p>
          <div className="ml-auto flex gap-1.5">
            <Button
              type="button"
              variant={spinning ? 'secondary' : 'outline'}
              size="sm"
              aria-pressed={spinning}
              onClick={() => {
                preview.current?.setSpinning(!spinning);
                setSpinning(!spinning);
              }}
            >
              {spinning ? <Square aria-hidden="true" /> : <RotateCw aria-hidden="true" />} Spin
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Reset 3D view"
              title="Reset 3D view"
              onClick={() => {
                preview.current?.setSpinning(false);
                preview.current?.reset();
                setSpinning(false);
              }}
            >
              <RotateCcw aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
