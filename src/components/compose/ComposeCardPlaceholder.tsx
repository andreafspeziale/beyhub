import { Card, CardContent } from '@/components/ui/card';
import { PARTS } from '@/constants/beyblade.constants';

export function ComposeCardPlaceholder({ result = false }: { result?: boolean }) {
  return (
    <Card
      aria-hidden="true"
      className="border-dashed border-muted-foreground/30 bg-transparent shadow-none"
    >
      <CardContent className="p-4 space-y-4">
        <div className="space-y-2">
          <div className="h-7 w-40 mx-auto rounded bg-muted-foreground/10" />
          <div className="flex h-5.5 justify-center gap-1 *:rounded-full *:bg-muted-foreground/10">
            {result ? (
              <div className="w-20" />
            ) : (
              <>
                <div className="w-8" />
                <div className="w-24" />
                <div className="w-12" />
                <div className="w-8" />
              </>
            )}
          </div>
        </div>
        <div className="beyblade-preview-slot flex flex-col justify-center gap-3 rounded-lg bg-muted-foreground/10 p-4">
          {result &&
            PARTS.map(({ key, icon: Icon }) => (
              <div key={key} className="flex items-center gap-3">
                <Icon className="size-5 text-muted-foreground/30" />
                <div className="h-4 flex-1 rounded bg-muted-foreground/10" />
              </div>
            ))}
        </div>
      </CardContent>
    </Card>
  );
}
