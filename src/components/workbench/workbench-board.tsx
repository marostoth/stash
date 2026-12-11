import { motion } from 'motion/react';
import { CollectionSection } from '@/components/workbench/collection-section';
import { DetailsView } from '@/components/workbench/details-view';
import { EmptyState } from '@/components/workbench/empty-state';
import { NotesSpaceView } from '@/components/workbench/notes-space-view';
import { QuickLaunchBar } from '@/components/workbench/quick-launch-bar';
import { TagFilterBar } from '@/components/workbench/tag-filter-bar';
import {
  EmptySpaceNotice,
  NoFilterMatchesNotice,
} from '@/components/workbench/workbench-empty-states';
import { WorkbenchSkeleton } from '@/components/workbench/workbench-skeleton';
import { resolveViewSwitchMotion } from '@/lib/motion/presets';
import type { NotesSpaceSnapshot } from '@/lib/notes/notes-space';
import {
  type CardDensity,
  type Collection,
  DEFAULT_SPACE_ID,
  type LinkItem,
  type Space,
  type SpaceViewMode,
  type StashSettings,
} from '@/lib/types/stash';
import { filterHiddenChecked } from '@/lib/utils/checked-filter';
import type { FilteredCollectionGroup } from '@/lib/utils/search';
import { useUiStore } from '@/store/ui-store';

interface WorkbenchBoardProps {
  loading: boolean;
  spaces: readonly Space[];
  spaceById: ReadonlyMap<string, Space>;
  collections: readonly Collection[];
  activeSpaceCollections: readonly Collection[];
  activeSpaceCollectionIds: ReadonlySet<string>;
  links: readonly LinkItem[];
  groups: readonly FilteredCollectionGroup[];
  activeSpace: Space | undefined;
  resolvedSpaceId: string;
  effectiveSpaceId: string;
  activeViewMode: SpaceViewMode;
  notesViewMode: SpaceViewMode;
  effectiveDensity: CardDensity;
  wideBoard: boolean;
  defaultCurrency: string;
  settings: StashSettings;
  searchQuery: string;
  starredOnly: boolean;
  searchAllSpaces: boolean;
  isFiltering: boolean;
  hideCheckedInSpace: boolean;
  spaceSlideX: number;
  fxDeskJolt: boolean;
  fxHoverSheen: boolean;
  fxAmbientWaves: boolean;
  isNotesSpaceActive: boolean;
  notesSnapshot: NotesSpaceSnapshot;
  notesCollapsedGroupIds: ReadonlySet<string>;
  onToggleNotesGroupCollapse: (collectionId: string) => void;
  onLocateLink: (link: LinkItem) => void;
  onSelectSpace: (spaceId: string) => void;
  onCreateCollection: () => void;
  onClearFilters: () => void;
}

export function WorkbenchBoard({
  loading,
  spaces,
  spaceById,
  collections,
  activeSpaceCollections,
  activeSpaceCollectionIds,
  links,
  groups,
  activeSpace,
  resolvedSpaceId,
  effectiveSpaceId,
  activeViewMode,
  notesViewMode,
  effectiveDensity,
  wideBoard,
  defaultCurrency,
  settings,
  searchQuery,
  starredOnly,
  searchAllSpaces,
  isFiltering,
  hideCheckedInSpace,
  spaceSlideX,
  fxDeskJolt,
  fxHoverSheen,
  fxAmbientWaves,
  isNotesSpaceActive,
  notesSnapshot,
  notesCollapsedGroupIds,
  onToggleNotesGroupCollapse,
  onLocateLink,
  onSelectSpace,
  onCreateCollection,
  onClearFilters,
}: WorkbenchBoardProps) {
  const revealedLinkId = useUiStore((s) => s.revealedLinkId);
  const effectiveViewMode = isNotesSpaceActive ? notesViewMode : activeViewMode;

  return (
    <div className="px-5 py-7 sm:px-8 sm:py-8">
      <div
        className={
          // `@container`: card grids pick columns from this width.
          wideBoard
            ? '@container mx-auto max-w-[1720px]'
            : '@container mx-auto max-w-[1320px]'
        }
      >
        {!isNotesSpaceActive &&
          (settings.quickLaunchVisible === true ||
            settings.tagBarVisible === true) && (
            <div className="mb-7 space-y-2.5 empty:mb-0">
              {settings.quickLaunchVisible === true && (
                <QuickLaunchBar
                  links={links}
                  activeSpaceCollectionIds={activeSpaceCollectionIds}
                  openInNewTab={settings.openLinkInNewTab}
                  wideBoard={wideBoard}
                />
              )}

              {settings.tagBarVisible === true && (
                <TagFilterBar
                  links={links}
                  activeSpaceCollectionIds={activeSpaceCollectionIds}
                  searchAllSpaces={searchAllSpaces}
                  wideBoard={wideBoard}
                />
              )}
            </div>
          )}

        <motion.div
          key={`${effectiveSpaceId}:${effectiveViewMode}`}
          {...resolveViewSwitchMotion(settings.motionMode, spaceSlideX)}
        >
          {loading ? (
            <WorkbenchSkeleton
              density={effectiveDensity}
              wideBoard={wideBoard}
            />
          ) : isNotesSpaceActive ? (
            <NotesSpaceView
              snapshot={notesSnapshot}
              viewMode={notesViewMode}
              density={settings.density}
              wideBoard={wideBoard}
              searchQuery={searchQuery}
              starredOnly={starredOnly}
              isFiltering={isFiltering}
              collapsedGroupIds={notesCollapsedGroupIds}
              onToggleGroupCollapse={onToggleNotesGroupCollapse}
              onSelectSpace={onSelectSpace}
              onLocateLink={onLocateLink}
              onClearFilters={onClearFilters}
              motionMode={settings.motionMode}
              soundEffects={settings.soundEffects}
              fxAmbientWaves={fxAmbientWaves}
            />
          ) : collections.length === 0 ? (
            <EmptyState />
          ) : !isFiltering && activeSpaceCollections.length === 0 ? (
            <EmptySpaceNotice
              spaceName={activeSpace?.name ?? 'this Space'}
              onCreateCollection={onCreateCollection}
            />
          ) : groups.length === 0 ? (
            <NoFilterMatchesNotice
              starredOnly={starredOnly}
              searchQuery={searchQuery}
              searchAllSpaces={searchAllSpaces}
              spacesCount={spaces.length}
              onClear={onClearFilters}
            />
          ) : activeViewMode === 'details' ? (
            <DetailsView
              activeSpace={activeSpace}
              groups={groups}
              spaces={spaces}
              isFiltering={isFiltering}
              hideChecked={hideCheckedInSpace}
              searchAllSpaces={searchAllSpaces}
              openInNewTab={settings.openLinkInNewTab}
              defaultCurrency={defaultCurrency}
              motionMode={settings.motionMode}
              fxAmbientWaves={fxAmbientWaves}
              soundEffects={settings.soundEffects}
              hoverPreviews={settings.hoverPreviews}
              onSwitchSpace={onSelectSpace}
            />
          ) : (
            <div className="space-y-10">
              {groups.map(
                ({ collection, links: collectionLinks }, colIndex) => {
                  const colSpaceId = collection.spaceId ?? DEFAULT_SPACE_ID;
                  const outsideActiveSpace =
                    isFiltering &&
                    searchAllSpaces &&
                    colSpaceId !== resolvedSpaceId
                      ? spaceById.get(colSpaceId)
                      : undefined;
                  const displayedLinks = filterHiddenChecked(
                    collectionLinks,
                    hideCheckedInSpace,
                    revealedLinkId,
                  );
                  return (
                    <CollectionSection
                      key={collection.id}
                      collection={collection}
                      index={colIndex}
                      links={displayedLinks}
                      spaces={spaces}
                      spaceBadge={outsideActiveSpace}
                      onSwitchSpace={onSelectSpace}
                      openInNewTab={settings.openLinkInNewTab}
                      defaultCurrency={defaultCurrency}
                      density={effectiveDensity}
                      wideBoard={wideBoard}
                      forceExpanded={isFiltering}
                      dragDisabled={isFiltering}
                      isLastCollection={colIndex === groups.length - 1}
                      hasHiddenChecked={
                        hideCheckedInSpace &&
                        displayedLinks.length < collectionLinks.length
                      }
                      motionMode={settings.motionMode}
                      fxDeskJolt={fxDeskJolt}
                      fxHoverSheen={fxHoverSheen}
                      fxAmbientWaves={fxAmbientWaves}
                      soundEffects={settings.soundEffects}
                      hoverPreviews={settings.hoverPreviews}
                    />
                  );
                },
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
