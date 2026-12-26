import type { ReactNode } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface CardDetailsProps {
  label: string;
  children: ReactNode;
}

export function CardDetails({ label, children }: CardDetailsProps) {
  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="details">
        <AccordionTrigger className="cursor-pointer justify-end gap-2 py-2 text-muted-foreground hover:no-underline">
          {label}
        </AccordionTrigger>
        <AccordionContent className="space-y-4 pt-2">{children}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
