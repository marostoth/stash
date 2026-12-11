import { useDroppable } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import {
  ArrowUpRight,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  Plus,
  Sparkles,
  StickyNote,
  Tag,
} from 'lucide-react';
import { type CSSProperties, memo } from 'react';
import { toast } from 'sonner';
import { CollectionAppearancePopover } from '@/components/CollectionAppearancePopover';
import { InlineProgressPill } from '@/components/ui/ai-activity-panel';
import { Button } from '@/components/ui/button';
import { Tip } from '@/components/ui/tooltip';
import { CollectionActionsMenu } from '@/components/workbench/collection-actions-menu';
import { CollectionGridItem } from '@/components/workbench/collection-grid-item';
import {
  CollectionHeaderBadges,
  DropSlotPlaceholder,
  EmptyCollectionDropButton,
  resolveCollectionGridClass,
} from '@/components/workbench/collection-header-badges';
import { CollectionMotionShell } from '@/components/workbench/collection-motion-shell';
import { CollectionSortMenu } from '@/components/workbench/collection-sort-menu';
import { CollectionTitleButton } from '@/components/workbench/collection-title-button';
import { CollectionToolsDrawer } from '@/components/workbench/collection-tools-drawer';
import { wakeCollection } from '@/components/workbench/collection-wake';
import { deleteCollectionWithUndo } from '@/components/workbench/delete-collection-toast';
import { SmoothCollapse } from '@/components/workbench/smooth-collapse';
import { useAutoTagSweep } from '@/hooks/use-auto-tag-sweep';
import { useCollectionMove } from '@/hooks/use-collection-move';
import { useProgressiveReveal } from '@/hooks/use-progressive-reveal';
import { DEAL_IN_MAX_CARDS, isTactileMotion } from '@/lib/motion/presets';
import { stashRepo } from '@/lib/storage/repo';
import { isEligibleForAutoTag } from '@/lib/tagging/auto-tagger';
import {
  type CardDensity,
  type Collection,
  DEFAULT_SPACE_ID,
  isNoteItem,
  type LinkItem,
  type MotionMode,
  type Space,
  TAB_GROUP_COLOR_SWATCH,
} from '@/lib/types/stash';
import { reorderBlock } from '@/lib/ui/card-move';
import { cn } from '@/lib/utils/cn';
import {
  formatCurrencySummaries,
  summarizePrices,
} from '@/lib/utils/price-math';
import { propsEqualWithShallowArrays } from '@/lib/utils/structural-sharing';
import { useFxStore } from '@/store/fx-store';
import { useSelectionStore } from '@/store/selection-store';
import { useUiStore } from '@/store/ui-store';

interface CollectionSectionProps {
  collection: Collection;
  index: number;
  links: readonly LinkItem[];
  spaces: readonly Space[];
  spaceBadge?: Space;
  onSwitchSpace?: (spaceId: string) => void;
  openInNewTab: boolean;
  defaultCurrency?: string;
  density: CardDensity;
  wideBoard?: boolean;
  forceExpanded: boolean;
  dragDisabled: boolean;
  /** The last collection of its Space: Move down is off (spec 003). */
  isLastCollection?: boolean;
  hasHiddenChecked?: boolean;
  motionMode: MotionMode;
  fxDeskJolt?: boolean;
  fxHoverSheen?: boolean;
  fxAmbientWaves?: boolean;
  soundEffects: boolean;
  hoverPreviews: boolean;
}

export const CollectionSection = memo(function CollectionSection({
  collection,
  index,
  links,
  spaces,
  spaceBadge,
  onSwitchSpace,
  openInNewTab,
  defaultCurrency = 'GBP',
  density,
  wideBoard = false,
  forceExpanded,
  dragDisabled,
  isLastCollection = false,
  hasHiddenChecked = false,
  motionMode,
  fxDeskJolt = true,
  fxHoverSheen = true,
  fxAmbientWaves = true,
  soundEffects,
  hoverPreviews,
}: CollectionSectionProps) {
  const {
    openCreateLink,
    openEditCollection,
    openTriage,
    triggerCollectionCascade,
  } = useUiStore.getState();
  const isCascading = useUiStore((s) =>
    s.cascadingCollectionIds.includes(collection.id),
  );
  const isWaking = useFxStore((s) => s.wakingCollectionId === collection.id);
  const dragInsertIndex = useFxStore((s) =>
    s.dragInsertTarget?.collectionId === collection.id
      ? s.dragInsertTarget.index
      : null,
  );
  const tactile = isTactileMotion(motionMode);
  const autoTag = useAutoTagSweep(collection.id);
  // Big grids (e.g. a 48-tab session) mount over a few frames, not all at once.
  const revealCount = useProgressiveReveal(links.length);
  // A Notes Space `Locate` target must exist now, not after the reveal.
  const locateIndex = useUiStore((s) =>
    s.revealedLinkId ? links.findIndex((l) => l.id === s.revealedLinkId) : -1,
  );
  const renderCount = Math.max(revealCount, locateIndex + 1);
  const untaggedCount = links.filter(isEligibleForAutoTag).length;

  const {
    ref: sortableRef,
    handleRef,
    isDragging,
  } = useSortable({
    id: `collection:${collection.id}`,
    type: 'collection',
    accept: 'collection',
    index,
    disabled: dragDisabled,
    data: {
      kind: 'collection',
      collection,
      index,
    },
  });

  const { ref: dropRef, isDropTarget } = useDroppable({
    id: `collection-drop:${collection.id}`,
    accept: ['link', 'open-tab'],
    collisionPriority: 1,
    data: {
      kind: 'collection-drop',
      collectionId: collection.id,
    },
  });

  const isCollapsed = collection.collapsed && !forceExpanded;
  const isAutoSorted =
    collection.sortMode !== undefined && collection.sortMode !== 'manual';
  const moveBlock = reorderBlock({
    filtering: dragDisabled,
    sorted: isAutoSorted,
    hiddenDone: hasHiddenChecked,
  });
  const collectionMove = useCollectionMove(collection.id, collection.name);
  const colorHex =
    collection.tintColor ?? TAB_GROUP_COLOR_SWATCH[collection.color];
  const viewMode = collection.viewMode ?? 'compact';
  const tintStyle = collection.tintColor
    ? ({ '--collection-tint': collection.tintColor } as CSSProperties)
    : undefined;

  const handleToggleViewMode = () =>
    void stashRepo.updateCollection(collection.id, {
      viewMode: viewMode === 'cover' ? 'compact' : 'cover',
    });

  const handleToggleCollapse = () => {
    if (collection.collapsed) triggerCollectionCascade(collection.id);
    void stashRepo.toggleCollectionCollapsed(collection.id);
  };

  const handleDeleteCollection = () =>
    deleteCollectionWithUndo(collection.id, collection.name);

  const handleMoveToSpace = async (targetSpace: Space) => {
    const moved = await stashRepo.moveCollectionToSpace(
      collection.id,
      targetSpace.id,
    );
    if (moved)
      toast.success(`Moved "${collection.name}" to ${targetSpace.name}`);
  };

  const currentSpaceId =
    collection.spaceId ?? spaces[0]?.id ?? DEFAULT_SPACE_ID;
  const otherSpaces = spaces.filter((s) => s.id !== currentSpaceId);
  const collectionTotalText = formatCurrencySummaries(
    summarizePrices(links, defaultCurrency),
  );
  const starredLinks = links.filter((l) => l.starred === true);
  const starredTotalText = formatCurrencySummaries(
    summarizePrices(starredLinks, defaultCurrency),
  );

  const runWakeAction = (mode: 'group' | 'window') =>
    wakeCollection(mode, {
      collection,
      links,
      soundEffects,
      motionMode,
      fxDeskJolt,
      fxAmbientWaves,
    });
  const handleWakeUp = () => runWakeAction('group');
  const handleOpenInNewWindow = () => runWakeAction('window');

  const handleSelectLinks = () => {
    const { selectedIds, selectAll } = useSelectionStore.getState();
    selectAll([...selectedIds, ...links.map((l) => l.id)]);
    toast('Click cards to add or remove them. Esc clears.', {
      id: 'select-links-hint',
    });
  };

  return (
    <section
      ref={sortableRef}
      data-collection-id={collection.id}
      className={cn(
        'rounded-card transition-colors',
        isDragging && 'opacity-40',
      )}
    >
      <div ref={dropRef}>
        <CollectionMotionShell
          collectionId={collection.id}
          motionMode={motionMode}
          tintStyle={tintStyle}
          hasTint={Boolean(collection.tintColor)}
          isDropTarget={isDropTarget}
        >
          {/* Collection Header */}
          <div
            data-collection-header=""
            className={cn(
              'relative flex items-center justify-between gap-2 transition-transform duration-150',
              isDropTarget && tactile && '-translate-y-0.5',
            )}
          >
            {motionMode === 'arcade' && fxAmbientWaves && isWaking && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              >
                <div className="stash-action-sweep absolute inset-y-0 w-1/2" />
              </div>
            )}
            <div className="flex min-w-0 items-center gap-1.5">
              {!dragDisabled && (
                <Tip label="Drag to reorder collection">
                  <button
                    ref={handleRef}
                    type="button"
                    aria-label={`Reorder ${collection.name}`}
                    aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                    onKeyDown={collectionMove.onHandleKeyDown}
                    className="inline-flex h-6 w-5 shrink-0 items-center justify-center rounded-inner text-fg-muted/60 transition-colors hover:bg-card hover:text-fg cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </button>
                </Tip>
              )}

              <CollectionTitleButton
                collection={collection}
                isCollapsed={isCollapsed}
                colorHex={colorHex}
                onToggle={handleToggleCollapse}
              >
                <CollectionHeaderBadges
                  collection={collection}
                  linkCount={links.length}
                  collectionTotalText={collectionTotalText}
                  starredCount={starredLinks.length}
                  starredTotalText={starredTotalText}
                  spaceBadge={spaceBadge}
                  motionMode={motionMode}
                  fxAmbientWaves={fxAmbientWaves}
                  onSwitchSpace={onSwitchSpace}
                />
              </CollectionTitleButton>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {/* Tools unfold like the card action drawer. They sit first, so
                  Wake Up and the AI buttons keep the right edge. */}
              <CollectionToolsDrawer
                label={`Tools for ${collection.name}`}
                animated={tactile}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openCreateLink(collection.id, 'link')}
                  className="h-7 gap-1 px-2 text-ui text-fg-muted hover:text-fg"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Add Link</span>
                </Button>

                <Tip label="Add standalone Markdown note">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openCreateLink(collection.id, 'note')}
                    aria-label={`Add note to ${collection.name}`}
                    data-tour="standalone-notes"
                    className="h-7 w-7 text-fg-muted hover:text-accent"
                  >
                    <StickyNote className="h-3.5 w-3.5" />
                  </Button>
                </Tip>

                <Tip
                  label={
                    viewMode === 'cover'
                      ? 'Cover view active (click for Compact)'
                      : 'Compact view active (click for Visual Cover view)'
                  }
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleToggleViewMode}
                    aria-label={`Switch ${collection.name} to ${viewMode === 'cover' ? 'compact' : 'visual cover'} view`}
                    className={cn(
                      'h-7 w-7 text-fg-muted hover:text-accent',
                      viewMode === 'cover' && 'bg-accent/15 text-accent',
                    )}
                  >
                    {viewMode === 'cover' ? (
                      <ImageIcon className="h-3.5 w-3.5" />
                    ) : (
                      <LayoutGrid className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </Tip>

                <CollectionSortMenu collection={collection} />

                <CollectionAppearancePopover
                  collection={collection}
                  sampleLinkTitles={links.slice(0, 5).map((l) => l.title)}
                />

                <CollectionActionsMenu
                  collectionName={collection.name}
                  hasLinks={links.length > 0}
                  otherSpaces={otherSpaces}
                  onAddLink={() => openCreateLink(collection.id)}
                  onWakeUp={() => void handleWakeUp()}
                  onOpenInNewWindow={() => void handleOpenInNewWindow()}
                  onSelectLinks={handleSelectLinks}
                  onEditCollection={() => openEditCollection(collection)}
                  canMoveUp={!dragDisabled && index > 0}
                  canMoveDown={!dragDisabled && !isLastCollection}
                  onMove={(direction) => void collectionMove.step(direction)}
                  onMoveToSpace={(targetSpace) =>
                    void handleMoveToSpace(targetSpace)
                  }
                  onDeleteCollection={() => void handleDeleteCollection()}
                />
              </CollectionToolsDrawer>

              {autoTag.running ? (
                <InlineProgressPill
                  label={`Tagging ${autoTag.progress?.current ?? 1} / ${autoTag.progress?.total ?? untaggedCount}...`}
                  current={autoTag.progress?.current ?? 1}
                  total={autoTag.progress?.total ?? untaggedCount}
                  onCancel={autoTag.cancel}
                />
              ) : (
                untaggedCount > 0 && (
                  <Tip
                    label={`Auto-tag ${untaggedCount} untagged link${untaggedCount === 1 ? '' : 's'}`}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void autoTag.start()}
                      className="h-7 gap-1 px-2 text-ui text-fg/80 hover:text-accent"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      <span className="hidden md:inline">Auto-Tag</span>
                    </Button>
                  </Tip>
                )
              )}

              {collection.isSession && links.length > 0 && (
                <Tip label="Auto-categorize and file links from this session">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openTriage(collection.id)}
                    className="h-7 gap-1 border-accent/45 px-2 text-ui text-accent hover:bg-accent/10"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Auto-Categorize</span>
                  </Button>
                </Tip>
              )}

              {links.some((l) => !isNoteItem(l)) && (
                <Tip label="Open all links in a Chrome Tab Group">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleWakeUp()}
                    className="h-7 gap-1 px-2 text-ui text-fg-muted hover:text-fg"
                  >
                    <span>Wake Up</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Tip>
              )}
            </div>
          </div>

          {/* Links Grid (native CSS grid-rows smooth expand/collapse) */}
          <SmoothCollapse open={!isCollapsed} motionMode={motionMode}>
            <div className="-mx-0.5 px-0.5 py-1">
              {links.length > 0 ? (
                <ul
                  aria-label={collection.name}
                  className={resolveCollectionGridClass(
                    density,
                    viewMode,
                    wideBoard,
                  )}
                >
                  {links.slice(0, renderCount).map((link, cardIndex) => (
                    <CollectionGridItem
                      key={link.id}
                      link={link}
                      index={cardIndex}
                      showInsertBefore={dragInsertIndex === cardIndex}
                      openInNewTab={openInNewTab}
                      density={density}
                      dragDisabled={
                        dragDisabled || isAutoSorted || hasHiddenChecked
                      }
                      motionMode={motionMode}
                      fxDeskJolt={fxDeskJolt}
                      fxHoverSheen={fxHoverSheen}
                      fxAmbientWaves={fxAmbientWaves}
                      soundEffects={soundEffects}
                      cascadeActive={
                        isCascading && cardIndex < DEAL_IN_MAX_CARDS
                      }
                      wakeWaveActive={isWaking}
                      hoverPreviews={hoverPreviews}
                      viewMode={viewMode}
                      collectionTint={collection.tintColor}
                      collectionName={collection.name}
                      moveBlock={moveBlock}
                    />
                  ))}
                  {dragInsertIndex === -1 && (
                    <DropSlotPlaceholder density={density} />
                  )}
                </ul>
              ) : (
                <EmptyCollectionDropButton
                  collectionName={collection.name}
                  isDropTarget={isDropTarget}
                  onAddLink={() => openCreateLink(collection.id)}
                />
              )}
            </div>
          </SmoothCollapse>
        </CollectionMotionShell>
      </div>
    </section>
  );
}, propsEqualWithShallowArrays);
