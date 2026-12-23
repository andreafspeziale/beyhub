import { useRevalidator, useRouteError } from 'react-router';
import { Button } from '@/components/ui/button';

export class CatalogueError extends Error {}

export function ErrorFallback() {
  const error = useRouteError();
  const { revalidate, state } = useRevalidator();
  const catalogue = error instanceof CatalogueError;
  return (
    <div
      role="alert"
      className="m-auto max-w-md space-y-4 rounded-lg bg-destructive/10 p-8 text-center"
    >
      <h1 className="text-lg font-semibold text-destructive">
        {catalogue ? 'Error Loading Data' : 'Something went wrong'}
      </h1>
      <p className="text-muted-foreground">
        {catalogue ? error.message : 'This page could not be loaded. Please try again.'}
      </p>
      <div className="flex justify-center gap-4">
        <Button
          type="button"
          className="cursor-pointer"
          disabled={state !== 'idle'}
          onClick={() => (catalogue ? revalidate() : window.location.reload())}
        >
          Try Again
        </Button>
        {!catalogue && (
          <Button asChild variant="outline">
            <a href="/">Go Home</a>
          </Button>
        )}
      </div>
    </div>
  );
}
