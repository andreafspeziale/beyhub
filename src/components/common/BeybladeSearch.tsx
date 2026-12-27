import { Command as CommandIcon, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { preloadPreview } from '@/components/preview/loadBeybladeModel';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { Beyblade } from '@/types/beyblade';
import { TypeBadge } from './TypeBadge';

interface BeybladeSearchProps {
  beyblades: Beyblade[];
  excludeIds: string[];
  onSelect: (beyblade: Beyblade) => void;
}

export function BeybladeSearch({ beyblades, excludeIds, onSelect }: BeybladeSearchProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const available = beyblades.filter((b) => !excludeIds.includes(b.id));
  const results = query
    ? available.filter((b) => b.name.toLowerCase().includes(query))
    : available.slice(0, 3);

  const hasModels = available.some((b) => b.model);
  const match = query && results.length === 1 ? results[0].model : undefined;
  useEffect(() => {
    if (open && hasModels) {
      return preloadPreview(match);
    }
  }, [open, hasModels, match]);

  useEffect(() => {
    function openSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        trigger.current?.scrollIntoView({ block: 'nearest' });
        setOpen(true);
      }
    }
    document.addEventListener('keydown', openSearch);
    return () => document.removeEventListener('keydown', openSearch);
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={trigger}
          type="button"
          className="w-full flex items-center gap-2 px-4 py-3 border rounded-lg bg-background hover:bg-accent transition-colors text-left cursor-pointer"
          aria-keyshortcuts="Meta+k Control+k"
        >
          <Search className="size-4 text-muted-foreground shrink-0" />
          <span className="flex-1 text-muted-foreground">Type a Beyblade</span>
          <span
            aria-hidden="true"
            className="flex items-center gap-1 text-xs text-muted-foreground"
          >
            <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border font-mono">
              <CommandIcon className="size-3 inline" />
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border font-mono">
              K
            </kbd>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start" aria-label="Choose a Beyblade">
        <Command shouldFilter={false} label="Search Beyblades">
          <CommandInput
            showIcon={false}
            className="text-base"
            placeholder="Shinobi Shadow..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>No Beyblades found</CommandEmpty>
            <CommandGroup>
              {results.map((beyblade) => (
                <CommandItem
                  key={beyblade.id}
                  value={beyblade.id}
                  onSelect={() => {
                    // Restore focus before a new row moves the search below the viewport.
                    trigger.current?.focus({ preventScroll: true });
                    onSelect(beyblade);
                    setOpen(false);
                    setSearch('');
                  }}
                  className="cursor-pointer"
                >
                  <span className="flex-1 wrap-anywhere">{beyblade.name}</span>
                  <TypeBadge type={beyblade.type} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
