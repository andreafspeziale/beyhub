import { BeybladeHeader } from '@/components/common/BeybladeHeader';
import { StatBars } from '@/components/common/Stats';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent } from '@/components/ui/card';
import { PARTS } from '@/constants/beyblade.constants';
import { cn } from '@/lib/utils';
import type { Beyblade } from '@/types/beyblade';
import { calculateTotalStats } from '@/utils/calculations';
import { BeybladePreview } from './BeybladePreview';

interface BeybladeCardProps {
  beyblade: Beyblade;
  opponent?: Beyblade;
  onRemove: () => void;
}

export function BeybladeCard({ beyblade, opponent, onRemove }: BeybladeCardProps) {
  return (
    <Card className="w-full min-w-0 group relative">
      <CardContent className="p-4 space-y-4">
        <BeybladeHeader beyblade={beyblade} onRemove={onRemove} />
        <BeybladePreview beyblade={beyblade} />
        <StatBars
          stats={calculateTotalStats(beyblade)}
          comparison={opponent && calculateTotalStats(opponent)}
          maxValue={300}
        />
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="details" className="border-none">
            <AccordionTrigger className="hover:no-underline py-2 justify-end gap-2 [&>svg]:ml-0 cursor-pointer">
              <span className="text-sm text-muted-foreground">Details</span>
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              {PARTS.map(({ key, label, icon: Icon, color }) => (
                <div key={key} className="space-y-3">
                  <h4 className="text-sm font-medium flex items-center gap-2 wrap-anywhere">
                    <Icon className={cn('size-4 shrink-0', color)} />
                    {label} - {beyblade[`${key}Name`]}
                  </h4>
                  <StatBars stats={beyblade[key]} comparison={opponent?.[key]} />
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

export function BeybladeCardPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="w-full rounded-lg border-2 border-dashed border-muted-foreground/30 bg-transparent"
    >
      <div className="p-4 space-y-4">
        {/* Title placeholder */}
        <div className="text-center space-y-2">
          <div className="h-6 w-48 mx-auto rounded bg-muted-foreground/10" />
          <div className="flex justify-center gap-1">
            <div className="h-5 w-16 rounded bg-muted-foreground/10" />
            <div className="h-5 w-20 rounded bg-muted-foreground/10" />
            <div className="h-5 w-12 rounded bg-muted-foreground/10" />
          </div>
        </div>
        {/* Image placeholder */}
        <div className="h-48 w-full rounded bg-muted-foreground/10" />
        {/* Stats placeholder */}
        <div className="space-y-3">
          <div className="h-6 w-full rounded bg-muted-foreground/10" />
          <div className="h-6 w-full rounded bg-muted-foreground/10" />
          <div className="h-6 w-full rounded bg-muted-foreground/10" />
        </div>
        {/* Details placeholder */}
        <div className="h-8 w-full rounded bg-muted-foreground/10" />
      </div>
    </div>
  );
}
