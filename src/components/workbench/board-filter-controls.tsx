import { Check, Clock, Filter, Flame, Star, Tag } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';
import type { SmartFilter } from '@/lib/utils/search';
import { useUiStore } from '@/store/ui-store';

const SMART_FILTER_LABELS: Record<SmartFilter, string> = {
  all: 'Views',
  recent: 'Recent 7d',
  frequent: 'Opened',
  untagged: 'Untagged',
};

const SMART_FILTER_ITEMS = [
  { id: 'all', label: 'All Links', Icon: Filter },
  { id: 'recent', label: 'Recently Added (7d)', Icon: Clock },
  { id: 'frequent', label: 'Recently Opened', Icon: Flame },
  { id: 'untagged', label: 'Untagged Links', Icon: Tag },
] as const;

/** Same look as the other Space bar chips (Hide done, collapse). */
export function boardChipClass(active: boolean): string {
  return cn(
    'stash-pressable inline-flex h-7 shrink-0 items-center gap-1.5 rounded-control border px-2 text-meta font-medium cursor-pointer',
    active
      ? 'border-transparent bg-accent/12 text-accent'
      : 'border-transparent text-fg-muted hover:bg-card hover:text-fg',
  );
}

interface BoardFilterControlsProps {
  starredCount: number;
  starredSubtotal?: string;
  /** Smart Views filter links only, so the Notes Space hides them. */
  hideSmartViews?: boolean;
}

/**
 * Board filters at the right of the Space bar: Starred and Smart Views.
 * They filter the board, like Hide done, so they live next to it.
 */
export function BoardFilterControls({
  starredCount,
  starredSubtotal,
  hideSmartViews = false,
}: BoardFilterControlsProps) {
  const starredOnly = useUiStore((s) => s.starredOnly);
  const toggleStarredOnly = useUiStore((s) => s.toggleStarredOnly);
  const smartFilter = useUiStore((s) => s.smartFilter);
  const setSmartFilter = useUiStore((s) => s.setSmartFilter);

  return (
    <>
      {(starredCount > 0 || starredOnly) && (
        <Tip
          label={
            starredOnly ? 'Showing starred links only' : 'Filter starred links'
          }
          shortcut={starredOnly ? 'clear-or-close' : undefined}
        >
          <button
            type="button"
            onClick={toggleStarredOnly}
            aria-pressed={starredOnly}
            aria-label={
              starredOnly
                ? 'Show all links (clear Starred filter)'
                : `Filter to ${starredCount} starred link${starredCount === 1 ? '' : 's'}`
            }
            className={boardChipClass(starredOnly)}
          >
            <Star
              className={cn(
                'h-3.5 w-3.5 shrink-0',
                starredOnly && 'fill-accent text-accent',
              )}
            />
            <span className="hidden xl:inline">Starred</span>
            <span className="tabular-nums">{starredCount}</span>
            {starredSubtotal && (
              <span className="hidden tabular-nums xl:inline">
                · {starredSubtotal}
              </span>
            )}
          </button>
        </Tip>
      )}

      {!hideSmartViews && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Tip label="Smart Views: Recently Added, Most Opened, Untagged">
              <button
                type="button"
                aria-label={`Smart filter view (${SMART_FILTER_LABELS[smartFilter]})`}
                className={boardChipClass(smartFilter !== 'all')}
              >
                <Filter className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xl:inline">
                  {SMART_FILTER_LABELS[smartFilter]}
                </span>
              </button>
            </Tip>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Smart Views</DropdownMenuLabel>
            {SMART_FILTER_ITEMS.map(({ id, label, Icon }) => (
              <DropdownMenuItem
                key={id}
                onSelect={() => setSmartFilter(id)}
                className="justify-between"
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 text-fg-muted" />
                  <span>{label}</span>
                </span>
                {smartFilter === id && (
                  <Check className="h-3.5 w-3.5 text-accent" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </>
  );
}
