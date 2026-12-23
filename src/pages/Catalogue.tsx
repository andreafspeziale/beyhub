import { type LoaderFunctionArgs, useRouteLoaderData } from 'react-router';
import { CatalogueError, ErrorFallback } from '@/components/error/ErrorFallback';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BeybladeDataSchema } from '@/schemas/beyblade.schema';

async function loadCatalogue({ request }: LoaderFunctionArgs) {
  try {
    const response = await fetch('/data/beyblades.json', { signal: request.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data: unknown = await response.json();
    return BeybladeDataSchema.parse(data).beyblades;
  } catch (cause) {
    request.signal.throwIfAborted();
    throw new CatalogueError('The Beyblade catalogue could not be loaded.', { cause });
  }
}

export const catalogueRoute = {
  id: 'catalogue',
  loader: loadCatalogue,
  HydrateFallback: CatalogueLoading,
  ErrorBoundary: ErrorFallback,
};

export function useCatalogue() {
  const entries = useRouteLoaderData<typeof loadCatalogue>(catalogueRoute.id);
  if (!entries) {
    throw new Error('This page needs the catalogue route');
  }
  return entries;
}

function CatalogueLoading() {
  return (
    <div className="m-auto w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-4">
      <output className="sr-only">Loading Beyblades…</output>
      <CardSkeleton />
      <CardSkeleton />
    </div>
  );
}

function CardSkeleton() {
  return (
    <Card className="w-full">
      <CardContent className="p-4 space-y-4">
        <div className="text-center space-y-2">
          <Skeleton className="h-6 w-48 mx-auto" />
          <div className="flex justify-center gap-1">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-12" />
          </div>
        </div>
        <Skeleton className="h-48 w-full" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      </CardContent>
    </Card>
  );
}
