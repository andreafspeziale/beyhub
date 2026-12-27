import { Focus, Pause, Play } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Beyblade, CompositionResult } from '@/types/beyblade';
import { downloadModels } from './loadBeybladeModel';
import type { ModelSources, mountBeybladePreview, PreviewPlacement } from './mountBeybladePreview';
import './BeybladePreview.css';

type Preview = ReturnType<typeof mountBeybladePreview>;

const controlClassName =
  'cursor-pointer bg-card dark:border-border dark:bg-card dark:hover:bg-accent';

function UnavailablePreview({ name }: { name: string }) {
  return (
    <output className="beyblade-preview-stage grid place-items-center rounded-lg border text-sm text-foreground/75">
      <span>
        3D preview unavailable<span className="sr-only"> for {name}</span>
      </span>
    </output>
  );
}

interface BeybladePreviewProps {
  beyblade: Beyblade;
  placement: PreviewPlacement;
}

export function BeybladePreview({ beyblade, placement }: BeybladePreviewProps) {
  const { name, model } = beyblade;
  return model ? (
    <InteractivePreview
      name={name}
      blade={model}
      ratchet={model}
      bit={model}
      placement={placement}
    />
  ) : (
    <UnavailablePreview name={name} />
  );
}

interface CompositionPreviewProps {
  result: CompositionResult;
  selected: readonly Beyblade[];
}

export function CompositionPreview({ result, selected }: CompositionPreviewProps) {
  const model = (id: string) => selected.find((b) => b.id === id)?.model;
  const blade = model(result.blade.fromBeybladeId);
  const ratchet = model(result.ratchet.fromBeybladeId);
  const bit = model(result.bit.fromBeybladeId);
  const name = `${result.blade.name} ${result.ratchet.name}${result.bit.name}`;
  return blade && ratchet && bit ? (
    <InteractivePreview name={name} blade={blade} ratchet={ratchet} bit={bit} placement="compose" />
  ) : (
    <UnavailablePreview name={name} />
  );
}

interface InteractivePreviewProps extends ModelSources {
  name: string;
  placement: PreviewPlacement;
}

function InteractivePreview({ name, blade, ratchet, bit, placement }: InteractivePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const preview = useRef<Preview | null>(null);
  const sources = useMemo(() => ({ blade, ratchet, bit }), [blade, ratchet, bit]);
  const [outcome, setOutcome] = useState<{ sources: ModelSources; ready: boolean }>();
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
    function unavailable() {
      if (!signal.aborted) {
        controller.abort();
        preview.current?.dispose();
        preview.current = null;
        setOutcome({ sources, ready: false });
      }
    }
    reducedMotion.addEventListener('change', pauseForReducedMotion, { signal });
    canvas.addEventListener('webglcontextlost', unavailable, { signal });
    const models = downloadModels(sources, signal);
    void import('./mountBeybladePreview')
      .then(async ({ mountBeybladePreview: mount }) => {
        if (signal.aborted) {
          return;
        }
        if (!preview.current) {
          preview.current = mount(canvas, placement);
          const autoplay = !reducedMotion.matches;
          preview.current.setSpinning(autoplay);
          setSpinning(autoplay);
        }
        await preview.current.show(sources, models, signal);
        if (!signal.aborted) {
          setOutcome({ sources, ready: true });
        }
      })
      .catch(unavailable);

    return () => controller.abort();
  }, [sources, placement]);

  // Reuse the camera, lighting and play state across changes of strategy.
  useEffect(
    () => () => {
      preview.current?.dispose();
      preview.current = null;
    },
    [],
  );

  const current = outcome?.sources === sources ? outcome : undefined;
  if (current && !current.ready) {
    return <UnavailablePreview name={name} />;
  }

  const ready = current?.ready ?? false;
  const rotationLabel = spinning ? 'Pause rotation' : 'Start rotation';
  return (
    <div
      className="beyblade-preview-stage relative isolate w-full min-w-0 overflow-hidden rounded-lg border"
      aria-busy={!ready}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-x-0 top-0 block h-[calc(100%-3.5rem)] min-h-36 w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing aria-hidden:invisible"
        aria-hidden={!ready}
        tabIndex={ready ? 0 : undefined}
        aria-label={`Interactive 3D model of ${name}`}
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
