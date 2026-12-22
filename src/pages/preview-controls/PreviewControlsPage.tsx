import { Link, useSearchParams } from 'react-router';
import { BeybladeCard, BeybladeCardSkeleton } from '@/components/comparison/BeybladeCard';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { useBeybladeData } from '@/hooks/useBeybladeData';
import './preview-controls.css';

const variants = [
  {
    id: 'a',
    name: 'Sotto scena',
    description:
      'Due pulsanti standard sotto la scena, allineati a destra. La soluzione più vicina al resto dell’app.',
  },
  {
    id: 'b',
    name: 'Solo icone',
    description:
      'Due piccoli pulsanti nell’angolo in basso a destra. Nessuna barra, il minimo ingombro.',
  },
  {
    id: 'c',
    name: 'Segmentata',
    description:
      'Un controllo unico e compatto in basso al centro. Bordi e colori dell’app, senza effetto vetro.',
  },
  {
    id: 'd',
    name: 'Bordo integrato',
    description:
      'Una sottile riga alla base della scena: Play/Pausa a sinistra, Reset a destra. Nessun elemento flottante.',
  },
  {
    id: 'e',
    name: 'In alto',
    description:
      'Comandi in alto a destra, sulla stessa linea del tag 3D. La base della scena rimane libera.',
  },
];

// shortcut: disposable design study; delete this folder and its route once a variant is chosen.
export function PreviewControlsPage() {
  const [params, setParams] = useSearchParams();
  const selected = variants.find((variant) => variant.id === params.get('variant')) ?? variants[0];
  const { beyblades, isLoading, error } = useBeybladeData();
  const drake = beyblades.find((beyblade) => beyblade.id === 'impact_drake_9_60LR');

  return (
    <Layout>
      <section className="mx-auto w-full max-w-4xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">Controlli 3D · 5 alternative</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Stesso modello, luce e dimensioni. Cambiano solo i comandi.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/compare">Compare</Link>
          </Button>
        </div>
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_390px] md:gap-10">
          <aside className="sticky top-2 z-20 rounded-lg border bg-background p-3 md:top-4 md:p-4">
            <fieldset
              aria-label="Alternative dei controlli"
              className="grid grid-cols-5 gap-2 md:grid-cols-1"
            >
              {variants.map((variant) => (
                <Button
                  key={variant.id}
                  type="button"
                  variant={selected.id === variant.id ? 'secondary' : 'outline'}
                  className="h-10 md:justify-start md:gap-3"
                  aria-label={`Variante ${variant.id.toUpperCase()} · ${variant.name}`}
                  aria-pressed={selected.id === variant.id}
                  aria-controls="control-study-preview"
                  onClick={() =>
                    setParams({ variant: variant.id }, { replace: true, preventScrollReset: true })
                  }
                >
                  <span className="font-mono text-xs">{variant.id.toUpperCase()}</span>
                  <span className="hidden md:inline">{variant.name}</span>
                </Button>
              ))}
            </fieldset>
            <div className="mt-3 min-h-20" aria-live="polite" aria-atomic="true">
              <h2 className="text-sm font-medium">
                {selected.id.toUpperCase()} · {selected.name}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {selected.description}
              </p>
            </div>
            <p className="mt-3 hidden border-t pt-3 text-xs leading-relaxed text-muted-foreground md:block">
              Passa da A a E: rotazione e inquadratura rimangono le stesse. Puoi anche cambiare tema
              dal controllo in alto. Questa pagina è temporanea; dopo la scelta teniamo soltanto la
              variante selezionata.
            </p>
          </aside>
          <div id="control-study-preview" data-control-variant={selected.id} className="min-w-0">
            {isLoading ? (
              <BeybladeCardSkeleton />
            ) : error || !drake ? (
              <p role="alert" className="rounded-lg border p-6 text-sm text-destructive">
                {error ?? 'Impact Drake non disponibile.'}
              </p>
            ) : (
              <BeybladeCard beyblade={drake} />
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
