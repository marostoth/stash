import { ChevronDown, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { getCuratedCollectionIcon } from '@/lib/themes/collection-icons';
import type { Collection } from '@/lib/types/stash';

interface CollectionTitleButtonProps {
  collection: Collection;
  isCollapsed: boolean;
  colorHex: string;
  onToggle: () => void;
  /** Badges rendered after the name (counts, totals, Space badge). */
  children?: ReactNode;
}

/** Collapse chevron + collection icon (curated, emoji, or color dot) + name. */
export function CollectionTitleButton({
  collection,
  isCollapsed,
  colorHex,
  onToggle,
  children,
}: CollectionTitleButtonProps) {
  const CuratedIcon = getCuratedCollectionIcon(collection.icon);
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!isCollapsed}
      className="group flex min-w-0 items-center gap-2 rounded-control pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 cursor-pointer"
    >
      <span className="text-fg-muted transition-colors group-hover:text-fg">
        {isCollapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
      </span>
      {CuratedIcon ? (
        <CuratedIcon
          className="h-4 w-4 shrink-0"
          style={{ color: colorHex }}
          aria-hidden="true"
        />
      ) : collection.icon ? (
        <span className="shrink-0 text-title leading-none" aria-hidden="true">
          {collection.icon}
        </span>
      ) : (
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: colorHex }}
          aria-hidden="true"
        />
      )}
      <h2 className="truncate text-title font-semibold tracking-tight text-fg">
        {collection.name}
      </h2>
      {children}
    </button>
  );
}
