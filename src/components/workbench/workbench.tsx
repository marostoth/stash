import { DragDropProvider, DragOverlay } from '@dnd-kit/react';
import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Toaster } from 'sonner';
import { OnboardingLayer } from '@/components/onboarding/onboarding-layer';
import { LiveAnnouncer } from '@/components/ui/live-announcer';
import { VfxCanvas } from '@/components/vfx-canvas';
import { BackgroundJobsTray } from '@/components/workbench/background-jobs-tray';
import { BoardFilterControls } from '@/components/workbench/board-filter-controls';
import { BulkActionBar } from '@/components/workbench/bulk-action-bar';
import { DndBlurGuard } from '@/components/workbench/dnd-blur-guard';
import { DragGhost } from '@/components/workbench/drag-ghost';
import { OpenTabsBridge } from '@/components/workbench/open-tabs-bridge';
import { OpenTabsSidebar } from '@/components/workbench/open-tabs-sidebar';
import { SpaceBar } from '@/components/workbench/space-bar';
import { TopBar } from '@/components/workbench/top-bar';
import { WallpaperLayer } from '@/components/workbench/wallpaper-layer';
import { WorkbenchBoard } from '@/components/workbench/workbench-board';
import { WORKBENCH_TOASTER_STYLE } from '@/components/workbench/workbench-empty-states';
import { WorkbenchModals } from '@/components/workbench/workbench-modals';
import { useRovingCardFallback } from '@/hooks/use-card-keys';
import { useContainerShake } from '@/hooks/use-container-shake';
import { useNotesSpaceController } from '@/hooks/use-notes-space-controller';
import { useStashData } from '@/hooks/use-stash-data';
import {
  useWorkbenchDnd,
  WORKBENCH_SENSORS,
  workbenchPlugins,
} from '@/hooks/use-workbench-dnd';
import {
  useOmniboxSearchHydration,
  useWorkbenchShortcuts,
} from '@/hooks/use-workbench-shortcuts';
import { isDragItemData } from '@/lib/dnd/types';
import {
  computeSpaceSlideDirection,
  isTactileMotion,
  resolveReducedMotionPolicy,
} from '@/lib/motion/presets';
import {
  isNoteBearingItem,
  isVirtualNotesSpace,
  NOTES_SPACE_ID,
  selectNotesKeyboardLinks,
} from '@/lib/notes/notes-space';
import { DEFAULT_SPACE_ID } from '@/lib/types/stash';
import { filterHiddenChecked } from '@/lib/utils/checked-filter';
import {
  formatCurrencySummaries,
  summarizePrices,
} from '@/lib/utils/price-math';
import { groupAndFilterCollections } from '@/lib/utils/search';
import { useBackgroundJobsStore } from '@/store/background-jobs-store';
import { useFxStore } from '@/store/fx-store';
import { useSelectionStore } from '@/store/selection-store';
import { useUiStore } from '@/store/ui-store';

export function Workbench() {
  const {
    spaces,
    collections,
    links,
    rules,
    settings,
    allThemes,
    activeTheme,
    loading,
    setOptimisticCollections,
    setOptimisticLinks,
  } = useStashData();
  const activeSpaceId = useUiStore((s) => s.activeSpaceId);
  const notesViewMode = useUiStore((s) => s.notesViewMode);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const starredOnly = useUiStore((s) => s.starredOnly);
  const smartFilter = useUiStore((s) => s.smartFilter);
  const selectedTags = useUiStore((s) => s.selectedTags);
  const searchAllSpaces = useUiStore((s) => s.searchAllSpaces);
  const revealedLinkId = useUiStore((s) => s.revealedLinkId);
  const uiActions = useUiStore.getState();
  const spaceSlideDirection = useFxStore((s) => s.spaceSlideDirection);
  const { setSpaceSlideDirection } = useFxStore.getState();
  const trayHeightPx = useBackgroundJobsStore((s) => s.trayHeightPx);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId) ?? spaces[0],
    [spaces, activeSpaceId],
  );
  const resolvedSpaceId = activeSpace?.id ?? DEFAULT_SPACE_ID;

  const handleSelectSpace = useCallback(
    (nextSpaceId: string) => {
      const currentId = isVirtualNotesSpace(activeSpaceId)
        ? NOTES_SPACE_ID
        : resolvedSpaceId;
      const dir = computeSpaceSlideDirection(
        [...spaces.map((s) => s.id), NOTES_SPACE_ID],
        currentId,
        nextSpaceId,
      );
      setSpaceSlideDirection(dir);
      uiActions.setActiveSpaceId(nextSpaceId);
    },
    [activeSpaceId, resolvedSpaceId, setSpaceSlideDirection, spaces, uiActions],
  );

  const notesCtrl = useNotesSpaceController({
    spaces,
    collections,
    links,
    activeSpaceId,
    searchQuery,
    starredOnly,
    loading,
    motionMode: settings.motionMode,
    onSelectSpace: handleSelectSpace,
  });
  const effectiveSpaceId = notesCtrl.isNotesSpaceActive
    ? NOTES_SPACE_ID
    : resolvedSpaceId;

  const {
    handleQuickStashTab,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
  } = useWorkbenchDnd({
    soundEffects: settings.soundEffects,
    motionMode: settings.motionMode,
    fxDeskJolt: settings.fxDeskJolt ?? true,
    onSwitchSpace: handleSelectSpace,
    onOptimisticCollections: setOptimisticCollections,
    onOptimisticLinks: setOptimisticLinks,
  });

  useOmniboxSearchHydration(searchInputRef);

  const spaceById = useMemo(
    () => new Map(spaces.map((s) => [s.id, s])),
    [spaces],
  );

  const activeSpaceCollections = useMemo(
    () =>
      collections.filter(
        (col) => (col.spaceId ?? DEFAULT_SPACE_ID) === resolvedSpaceId,
      ),
    [collections, resolvedSpaceId],
  );

  const activeSpaceCollectionIds = useMemo(
    () => new Set(activeSpaceCollections.map((c) => c.id)),
    [activeSpaceCollections],
  );
  const defaultCurrency = settings.defaultCurrency ?? 'GBP';

  const isNotesActive = notesCtrl.isNotesSpaceActive;
  // Inside the virtual Notes Space, starred counts cover note-bearing items
  // across every Space instead of leaking the fallback `spaces[0]` scope.
  const scopedStarredLinks = useMemo(
    () =>
      links.filter(
        (link) =>
          link.starred === true &&
          (isNotesActive
            ? isNoteBearingItem(link)
            : searchAllSpaces ||
              activeSpaceCollectionIds.has(link.collectionId)),
      ),
    [links, isNotesActive, searchAllSpaces, activeSpaceCollectionIds],
  );
  const starredCount = scopedStarredLinks.length;
  const starredSubtotal = useMemo(
    () =>
      formatCurrencySummaries(
        summarizePrices(scopedStarredLinks, defaultCurrency),
      ),
    [scopedStarredLinks, defaultCurrency],
  );

  const groups = useMemo(
    () =>
      groupAndFilterCollections(collections, links, searchQuery, {
        starredOnly,
        smartFilter,
        selectedTags,
        activeSpaceId: resolvedSpaceId,
        searchAllSpaces,
      }),
    [
      collections,
      links,
      searchQuery,
      starredOnly,
      smartFilter,
      selectedTags,
      resolvedSpaceId,
      searchAllSpaces,
    ],
  );

  const isFiltering =
    searchQuery.trim().length > 0 ||
    starredOnly ||
    smartFilter !== 'all' ||
    selectedTags.length > 0;
  const hideCheckedInSpace = activeSpace?.hideChecked === true && !isFiltering;
  const checkedCountInSpace = useMemo(
    () =>
      isNotesActive
        ? 0
        : links.filter(
            (link) =>
              link.checked === true &&
              activeSpaceCollectionIds.has(link.collectionId),
          ).length,
    [links, isNotesActive, activeSpaceCollectionIds],
  );
  const visibleLinks = useMemo(
    () =>
      isNotesActive
        ? selectNotesKeyboardLinks(
            notesCtrl.snapshot,
            notesCtrl.collapsedGroupIds,
            notesViewMode,
          )
        : groups.flatMap((group) => {
            if (group.collection.collapsed && !isFiltering) return [];
            return filterHiddenChecked(
              group.links,
              hideCheckedInSpace,
              revealedLinkId,
            );
          }),
    [
      isNotesActive,
      notesCtrl.snapshot,
      notesCtrl.collapsedGroupIds,
      notesViewMode,
      groups,
      isFiltering,
      hideCheckedInSpace,
      revealedLinkId,
    ],
  );

  const visibleLinkIds = useMemo(
    () => visibleLinks.map((l) => l.id),
    [visibleLinks],
  );
  const setOrderedVisibleIds = useSelectionStore((s) => s.setOrderedVisibleIds);
  const pruneMissingSelection = useSelectionStore((s) => s.pruneMissing);
  useEffect(() => {
    setOrderedVisibleIds(visibleLinkIds);
    pruneMissingSelection(new Set(links.map((l) => l.id)));
  }, [links, pruneMissingSelection, setOrderedVisibleIds, visibleLinkIds]);

  useRovingCardFallback();
  useWorkbenchShortcuts({
    searchInputRef,
    hoverPreviews: settings.hoverPreviews,
    visibleLinks,
    spaces,
    openLinkInNewTab: settings.openLinkInNewTab,
    onSelectSpace: handleSelectSpace,
    notesSpaceVisible: notesCtrl.snapshot.totalNoteCount > 0,
  });

  const effectiveDensity = activeSpace?.densityOverride ?? settings.density;
  const activeViewMode = activeSpace?.viewMode ?? 'grid';
  const wideBoard = settings.boardWidth === 'wide';
  const fxDeskJolt = settings.fxDeskJolt ?? true;
  const fxDragTilt = settings.fxDragTilt ?? true;
  const fxHoverSheen = settings.fxHoverSheen ?? true;
  const fxAmbientWaves = settings.fxAmbientWaves ?? true;
  const handleClearFilters = () => {
    uiActions.setSearchQuery('');
    uiActions.setStarredOnly(false);
    uiActions.setSmartFilter('all');
    uiActions.clearSelectedTags();
  };

  const spaceSlideActive =
    isTactileMotion(settings.motionMode) &&
    fxAmbientWaves &&
    spaceSlideDirection !== 0;

  const shakeScopeRef = useContainerShake(
    settings.motionMode === 'arcade' && fxDeskJolt,
  );

  return (
    <MotionConfig
      reducedMotion={resolveReducedMotionPolicy(settings.motionMode)}
      transition={settings.motionMode === 'off' ? { duration: 0 } : undefined}
    >
      <DragDropProvider
        sensors={WORKBENCH_SENSORS}
        plugins={workbenchPlugins}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <DndBlurGuard />
        <OpenTabsBridge />
        <div className="stash-backdrop relative flex h-screen flex-col overflow-hidden text-fg">
          <WallpaperLayer settings={settings} />

          <div
            ref={shakeScopeRef}
            className="relative z-[1] flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <TopBar
              searchInputRef={searchInputRef}
              allThemes={allThemes}
              activeTheme={activeTheme}
              settings={settings}
              totalLinks={links.length}
              spacesCount={spaces.length}
              wideBoard={wideBoard}
              hideCreateCollection={isNotesActive}
            />

            <div className="flex min-h-0 flex-1 overflow-hidden">
              <main
                onScroll={uiActions.dismissPreview}
                className="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
              >
                <SpaceBar
                  spaces={spaces}
                  collections={collections}
                  activeSpaceId={effectiveSpaceId}
                  checkedCountInSpace={checkedCountInSpace}
                  notesCount={notesCtrl.snapshot.totalNoteCount}
                  notesGroupCount={notesCtrl.snapshot.groups.length}
                  notesViewMode={notesViewMode}
                  notesAllCollapsed={notesCtrl.allCollapsed}
                  wideBoard={wideBoard}
                  motionMode={settings.motionMode}
                  fxAmbientWaves={fxAmbientWaves}
                  onSelectSpace={handleSelectSpace}
                  onSetNotesViewMode={uiActions.setNotesViewMode}
                  onToggleNotesAllCollapsed={notesCtrl.toggleAllCollapsed}
                  filters={
                    <BoardFilterControls
                      starredCount={starredCount}
                      starredSubtotal={
                        isNotesActive ? undefined : starredSubtotal || undefined
                      }
                      hideSmartViews={isNotesActive}
                    />
                  }
                />

                <WorkbenchBoard
                  loading={loading}
                  spaces={spaces}
                  spaceById={spaceById}
                  collections={collections}
                  activeSpaceCollections={activeSpaceCollections}
                  activeSpaceCollectionIds={activeSpaceCollectionIds}
                  links={links}
                  groups={groups}
                  activeSpace={activeSpace}
                  resolvedSpaceId={resolvedSpaceId}
                  effectiveSpaceId={effectiveSpaceId}
                  activeViewMode={activeViewMode}
                  notesViewMode={notesViewMode}
                  effectiveDensity={effectiveDensity}
                  wideBoard={wideBoard}
                  defaultCurrency={defaultCurrency}
                  settings={settings}
                  searchQuery={searchQuery}
                  starredOnly={starredOnly}
                  searchAllSpaces={searchAllSpaces}
                  isFiltering={isFiltering}
                  hideCheckedInSpace={hideCheckedInSpace}
                  spaceSlideX={spaceSlideActive ? spaceSlideDirection * 24 : 0}
                  fxDeskJolt={fxDeskJolt}
                  fxHoverSheen={fxHoverSheen}
                  fxAmbientWaves={fxAmbientWaves}
                  isNotesSpaceActive={notesCtrl.isNotesSpaceActive}
                  notesSnapshot={notesCtrl.snapshot}
                  notesCollapsedGroupIds={notesCtrl.collapsedGroupIds}
                  onToggleNotesGroupCollapse={notesCtrl.toggleGroupCollapse}
                  onLocateLink={notesCtrl.handleLocateLink}
                  onSelectSpace={handleSelectSpace}
                  onCreateCollection={uiActions.openCreateCollection}
                  onClearFilters={handleClearFilters}
                />
              </main>

              {settings.openTabsSidebarVisible && (
                <OpenTabsSidebar
                  collections={activeSpaceCollections}
                  activeSpaceId={resolvedSpaceId}
                  settings={settings}
                  onQuickStashTab={handleQuickStashTab}
                />
              )}
            </div>
          </div>

          <WorkbenchModals
            spaces={spaces}
            collections={collections}
            links={links}
            rules={rules}
            settings={settings}
            allThemes={allThemes}
            activeTheme={activeTheme}
            activeSpace={activeSpace}
            resolvedSpaceId={resolvedSpaceId}
            defaultCurrency={defaultCurrency}
          />

          <OnboardingLayer
            loading={loading}
            linkCount={links.length}
            motionMode={settings.motionMode}
          />

          <DragOverlay dropAnimation={null}>
            {(source) =>
              isDragItemData(source.data) ? (
                <DragGhost
                  data={source.data}
                  motionMode={settings.motionMode}
                  dragTiltEnabled={fxDragTilt}
                />
              ) : null
            }
          </DragOverlay>

          <BulkActionBar
            links={links}
            visibleLinkIds={visibleLinkIds}
            collections={collections}
            spaces={spaces}
            motionMode={settings.motionMode}
            fxDeskJolt={fxDeskJolt}
            soundEffects={settings.soundEffects}
          />

          <BackgroundJobsTray motionMode={settings.motionMode} />
          <VfxCanvas
            motionMode={settings.motionMode}
            dropDust={settings.fxDropDust ?? true}
            dropFissures={settings.fxDropFissures ?? true}
          />
          <LiveAnnouncer />
          <Toaster
            position="bottom-right"
            offset={{
              bottom: trayHeightPx > 0 ? trayHeightPx + 60 : 48,
              right: 16,
            }}
            theme={activeTheme.mode}
            toastOptions={{ style: WORKBENCH_TOASTER_STYLE }}
          />
        </div>
      </DragDropProvider>
    </MotionConfig>
  );
}
