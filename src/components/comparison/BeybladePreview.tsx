import { Focus, Pause, Play } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { ImageWithFallback } from '@/components/common/ImageWithFallback';
import { Button } from '@/components/ui/button';
import type { Beyblade } from '@/types/beyblade';
import type { mountBeybladePreview } from './mountBeybladePreview';
import './BeybladePreview.css';

type Preview = Awaited<ReturnType<typeof mountBeybladePreview>>;

const controlClassName = 'bg-card dark:border-border dark:bg-card dark:hover:bg-accent';

export function BeybladePreview({ beyblade, modelSrc }: { beyblade: Beyblade; modelSrc: string }) {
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
    const controller = new AbortController();
    const { signal } = controller;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function pauseForReducedMotion() {
      if (reducedMotion.matches) {
        preview.current?.setSpinning(false);
        setSpinning(false);
      }
    }
    function dispose() {
      controller.abort();
      reducedMotion.removeEventListener('change', pauseForReducedMotion);
      preview.current?.dispose();
      preview.current = null;
    }
    function fallback() {
      canvas?.removeEventListener('webglcontextlost', fallback);
      dispose();
      setStatus('unavailable');
    }
    reducedMotion.addEventListener('change', pauseForReducedMotion);
    canvas.addEventListener('webglcontextlost', fallback);
    void import('./mountBeybladePreview')
      .then(({ mountBeybladePreview: mount }) => mount(canvas, modelSrc, signal))
      .then((mounted) => {
        if (signal.aborted) {
          mounted.dispose();
          return;
        }
        preview.current = mounted;
        const autoplay = !reducedMotion.matches;
        mounted.setSpinning(autoplay);
        setSpinning(autoplay);
        setStatus('ready');
      })
      .catch(() => {
        if (!signal.aborted) {
          fallback();
        }
      });

    return () => {
      canvas.removeEventListener('webglcontextlost', fallback);
      dispose();
    };
  }, [modelSrc]);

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
  const rotationLabel = spinning ? 'Pause rotation' : 'Start rotation';
  return (
    <div className="beyblade-preview-stage relative isolate w-full min-w-0 overflow-hidden rounded-lg border">
      {!ready && <div className="absolute inset-0 grid place-items-center">{photo}</div>}
      <canvas
        ref={canvasRef}
        className="absolute inset-x-0 top-0 block h-[calc(100%-3.5rem)] w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing"
        hidden={!ready}
        tabIndex={ready ? 0 : undefined}
        aria-label={`Interactive 3D model of ${beyblade.name}`}
        aria-describedby={hint}
      />
      <p id={hint} className="sr-only">
        Drag or use arrow keys to rotate. Pause stops the rotation; Reset restores the initial view.
      </p>
      {ready && (
        <fieldset aria-label="3D view controls" className="absolute right-3 bottom-3 flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={controlClassName}
            aria-label={rotationLabel}
            title={rotationLabel}
            onClick={() => {
              preview.current?.setSpinning(!spinning);
              setSpinning(!spinning);
            }}
          >
            {spinning ? (
              <Pause aria-hidden="true" fill="currentColor" />
            ) : (
              <Play aria-hidden="true" fill="currentColor" />
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={controlClassName}
            aria-label="Reset 3D view"
            title="Reset 3D view"
            onClick={() => {
              preview.current?.setSpinning(false);
              preview.current?.reset();
              setSpinning(false);
            }}
          >
            <Focus aria-hidden="true" />
          </Button>
        </fieldset>
      )}
    </div>
  );
}
