import { ChevronDown, ChevronRight, Layers, SearchX } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Button } from '@/components/ui/button';
import { RollingNumber } from '@/components/ui/rolling-number';
import { Tip } from '@/components/ui/tooltip';
import { AttachedNoteCard } from '@/components/workbench/attached-note-card';
import { resolveCollectionGridClass } from '@/components/workbench/collection-header-badges';
import { NoteCard } from '@/components/workbench/note-card';
import { NotesSpaceDetailsRow } from '@/components/workbench/notes-space-details-row';
import { SmoothCollapse } from '@/components/workbench/smooth-collapse';
import type { NotesSpaceSnapshot } from '@/lib/notes/notes-space';
import { getCuratedCollectionIcon } from '@/lib/themes/collection-icons';
import {
  type CardDensity,
  type LinkItem,
  type MotionMode,
  type SpaceViewMode,
  TAB_GROUP_COLOR_SWATCH,
} from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

interface NotesSpaceViewProps {
  snapshot: NotesSpaceSnapshot;
  viewMode: SpaceViewMode;
  density: CardDensity;
  wideBoard: boolean;
  searchQuery: string;
  starredOnly: boolean;
  isFiltering: boolean;
  collapsedGroupIds: ReadonlySet<string>;
  onToggleGroupCollapse: (collectionId: string) => void;
  onSelectSpace: (spaceId: string) => void;
  onLocateLink: (link: LinkItem) => void;
  onClearFilters: () => void;
  motionMode: MotionMode;
  soundEffects: boolean;
  fxAmbientWaves: boolean;
}

/**
 * Virtual `Notes` Space workbench view: groups standalone Note cards and
 * attached Link `cardNote`s by their parent Collection (preserving collection
 * order) with clickable Space pills and both Grid & Details layouts.
 */
export function NotesSpaceView({
  snapshot,
  viewMode,
  density,
  wideBoard,
  searchQuery,
  starredOnly,
  isFiltering,
  collapsedGroupIds,
  onToggleGroupCollapse,
  onSelectSpace,
  onLocateLink,
  onClearFilters,
  motionMode,
  soundEffects,
  fxAmbientWaves,
}: NotesSpaceViewProps) {
  if (snapshot.groups.length === 0) {
    const trimmed = searchQuery.trim();
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-card border border-border bg-panel px-6 py-12 text-center">
        <SearchX className="mb-3 h-7 w-7 text-fg-muted" />
        <p className="text-title font-medium text-fg">
          {starredOnly && !trimmed
            ? 'No starred notes yet'
            : trimmed
              ? `No notes match "${trimmed}"`
              : 'No notes match the active filters'}
        </p>
        <p className="mt-1 text-ui text-fg-muted">
          Search matches standalone note content, attached link notes, parent
          titles, domains, and collection names.
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={onClearFilters}
          className="mt-4"
        >
          Clear Filters
        </Button>
      </div>
    );
  }

  const gridClass = resolveCollectionGridClass(density, 'compact', wideBoard);

  return (
    <div className="space-y-9">
      {snapshot.groups.map((group) => {
        const { collection, spaceId, spaceName, items } = group;
        const isCollapsed =
          !isFiltering && collapsedGroupIds.has(collection.id);
        const colorHex =
          collection.tintColor ?? TAB_GROUP_COLOR_SWATCH[collection.color];
        const CuratedIcon = getCuratedCollectionIcon(collection.icon);
        const tintStyle = collection.tintColor
          ? ({ '--collection-tint': collection.tintColor } as CSSProperties)
          : undefined;

        return (
          <section key={collection.id} className="rounded-card">
            <div
              style={tintStyle}
              className={cn(
                'rounded-card',
                collection.tintColor && 'stash-collection-tinted p-3',
              )}
            >
              {/* Parent Collection Header */}
              <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleGroupCollapse(collection.id)}
                    aria-expanded={!isCollapsed}
                    className="group flex min-w-0 items-center gap-2 rounded-control pr-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 cursor-pointer"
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
                      <span
                        className="shrink-0 text-title leading-none"
                        aria-hidden="true"
                      >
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
                    <span className="rounded-pill border border-hairline bg-panel/80 px-1.5 py-0.25 font-mono text-micro text-fg-muted">
                      <RollingNumber
                        value={items.length}
                        motionMode={motionMode}
                      />
                    </span>
                  </button>

                  <Tip label={`Open ${spaceName} Space`}>
                    <button
                      type="button"
                      onClick={() => onSelectSpace(spaceId)}
                      className="stash-pressable inline-flex shrink-0 items-center gap-1 rounded-pill border border-hairline bg-panel/75 px-2 py-0.5 font-mono text-micro text-fg-muted hover:border-accent/45 hover:text-fg cursor-pointer"
                    >
                      <Layers className="h-2.5 w-2.5 text-accent/80" />
                      <span className="max-w-[120px] truncate">
                        {spaceName}
                      </span>
                    </button>
                  </Tip>
                </div>
              </div>

              <SmoothCollapse open={!isCollapsed} motionMode={motionMode}>
                {viewMode === 'details' ? (
                  <div className="mt-3 overflow-hidden rounded-card border border-hairline bg-card/70">
                    {items.map((entry) => (
                      <NotesSpaceDetailsRow
                        key={`${entry.kind}:${entry.item.id}`}
                        entry={entry}
                        motionMode={motionMode}
                        soundEffects={soundEffects}
                        onLocate={onLocateLink}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={cn('mt-3 grid gap-3', gridClass)}>
                    {items.map((entry, idx) =>
                      entry.kind === 'standalone' ? (
                        <NoteCard
                          key={`standalone:${entry.item.id}`}
                          link={entry.item}
                          index={idx}
                          density={density}
                          dragDisabled
                          motionMode={motionMode}
                          fxAmbientWaves={fxAmbientWaves}
                          soundEffects={soundEffects}
                          cascadeActive={false}
                          deepPreview
                        />
                      ) : (
                        <AttachedNoteCard
                          key={`attached:${entry.item.id}`}
                          link={entry.item}
                          density={density}
                          motionMode={motionMode}
                          soundEffects={soundEffects}
                          onLocate={onLocateLink}
                        />
                      ),
                    )}
                  </div>
                )}
              </SmoothCollapse>
            </div>
          </section>
        );
      })}
    </div>
  );
}
