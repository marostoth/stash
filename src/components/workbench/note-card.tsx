import { useSortable } from '@dnd-kit/react/sortable';
import { StickyNote } from 'lucide-react';
import { motion } from 'motion/react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import {
  CardTagsRow,
  DeleteVaporPuff,
  resolveLinkCardMotion,
  StarredCardAccents,
  StarShimmerOverlay,
  showDeletedLinkToast,
  useNeighborJolt,
} from '@/components/workbench/card-effects';
import { DropSparks } from '@/components/workbench/drop-sparks';
import { NoteCardOverlay } from '@/components/workbench/note-card-overlay';
import { useNoteCardHover } from '@/hooks/use-note-card-hover';
import { playDelete, playTagPop, playUncheck } from '@/lib/audio/foley';
import {
  isArcadeMotion,
  isTactileMotion,
  TACTILE_SPRING,
} from '@/lib/motion/presets';
import { stashRepo } from '@/lib/storage/repo';
import type {
  CardDensity,
  CollectionViewMode,
  LinkItem,
  MotionMode,
} from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { HighlightText } from '@/lib/utils/highlight-match';
import { toggleMarkdownCheckboxLine } from '@/lib/utils/mini-markdown';
import { spawnDeleteForElement } from '@/lib/vfx/engine';
import { useFxStore } from '@/store/fx-store';
import { useSelectionStore } from '@/store/selection-store';
import { useUiStore } from '@/store/ui-store';

interface NoteCardProps {
  link: LinkItem;
  index: number;
  showInsertBefore?: boolean;
  density: CardDensity;
  dragDisabled: boolean;
  motionMode: MotionMode;
  fxDeskJolt?: boolean;
  fxHoverSheen?: boolean;
  fxAmbientWaves?: boolean;
  soundEffects: boolean;
  cascadeActive: boolean;
  viewMode?: CollectionViewMode;
  collectionTint?: string;
}

/**
 * Standalone Markdown Note Card sitting directly as a CSS grid child alongside
 * sibling `LinkCard`s. Keeps fixed grid rhythm at rest and lifts into a
 * center-anchored Warframe Mod-style portaled overlay (`z-50`) on ~180ms hover.
 */
export const NoteCard = memo(function NoteCard({
  link,
  index,
  showInsertBefore = false,
  density,
  dragDisabled,
  motionMode,
  fxDeskJolt = true,
  fxHoverSheen = true,
  fxAmbientWaves = true,
  soundEffects,
  cascadeActive,
  viewMode = 'compact',
  collectionTint,
}: NoteCardProps) {
  const { openEditLink, dismissPreview } = useUiStore.getState();
  const isKeyboardFocused = useUiStore(
    (s) => s.keyboardFocusedLinkId === link.id,
  );
  const settledBurstKey = useUiStore((s) =>
    s.settledLinkId === link.id ? s.settledSeq : 0,
  );
  const searchQuery = useUiStore((s) => s.searchQuery);
  const isStarFlashing = useFxStore((s) => s.starFlashLinkId === link.id);
  const { triggerStarFlash, triggerVacuumImplosion } = useFxStore.getState();
  const isSelected = useSelectionStore((s) => s.selectedIds.includes(link.id));
  const selectionMode = useSelectionStore((s) => s.selectedIds.length > 0);
  const { toggleSelect, selectRangeTo } = useSelectionStore.getState();

  const [vaporizing, setVaporizing] = useState(false);
  const outerElRef = useRef<HTMLDivElement | null>(null);
  const cardMeasureRef = useRef<HTMLDivElement | null>(null);
  const seenTagsRef = useRef<Set<string>>(new Set(link.tags));

  useEffect(() => {
    for (const tag of link.tags) {
      seenTagsRef.current.add(tag);
    }
  }, [link.tags]);

  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: `link:${link.id}`,
    type: 'link',
    accept: ['link', 'open-tab'],
    group: link.collectionId,
    index,
    disabled: dragDisabled,
    data: {
      kind: 'link',
      link,
      collectionId: link.collectionId,
      index,
    },
  });

  const arcade = isArcadeMotion(motionMode);
  const tactile = isTactileMotion(motionMode);
  const isReduced = motionMode === 'reduced';
  const isOff = motionMode === 'off';

  const hover = useNoteCardHover({
    linkId: link.id,
    cardRef: cardMeasureRef,
    isDragging,
    selectionMode,
    vaporizing,
    allowSettlePulse: tactile && !isOff && !isReduced,
  });

  // Keep @dnd-kit's active handleRef on the persistent outer grid slot whenever
  // the portaled overlay is closed, so fast collapsed drags never unmount handleRef.
  useEffect(() => {
    if (!hover.overlayPresent && outerElRef.current) {
      handleRef(outerElRef.current);
    }
  }, [handleRef, hover.overlayPresent]);

  const setOuterSlotRef = useCallback(
    (el: HTMLDivElement | null) => {
      outerElRef.current = el;
      ref(el);
    },
    [ref],
  );

  const isSettling = tactile && settledBurstKey > 0;
  const isStarred = Boolean(link.starred);
  const isChecked = Boolean(link.checked);
  const isMicro = density === 'micro';
  const isCompact = density === 'compact';
  const visibleTags = link.tags.slice(0, 3);
  const hiddenTagCount = Math.max(0, link.tags.length - visibleTags.length);
  const accentColor = collectionTint ?? 'var(--stash-accent)';

  const neighborJolt = useNeighborJolt(
    cardMeasureRef,
    link.id,
    link.collectionId,
    arcade && fxDeskJolt && !isDragging,
  );

  const handleCardClick = (event: React.MouseEvent) => {
    if (event.shiftKey) {
      event.preventDefault();
      selectRangeTo(link.id);
      return;
    }
    if (event.altKey || selectionMode) {
      event.preventDefault();
      toggleSelect(link.id);
      return;
    }
    dismissPreview();
    hover.dismissImmediate();
    openEditLink(link);
  };

  const handleToggleStar = async (event: React.MouseEvent) => {
    event.stopPropagation();
    const nextStarred = !isStarred;
    const res = await stashRepo.updateLink(link.id, { starred: nextStarred });
    if (res.ok && nextStarred) {
      playTagPop(soundEffects, motionMode);
      if (tactile && fxAmbientWaves) triggerStarFlash(link.id);
    }
  };

  const handleToggleChecklist = (lineIndex: number, nextChecked: boolean) => {
    const updated = toggleMarkdownCheckboxLine(link.note, lineIndex);
    if (nextChecked) playTagPop(soundEffects, motionMode);
    else playUncheck(soundEffects);
    void stashRepo.updateLink(link.id, { note: updated });
  };

  const handleQuickDelete = async (event: React.MouseEvent) => {
    event.stopPropagation();
    if (vaporizing) return;
    const snapshot: LinkItem = { ...link, tags: [...link.tags] };
    hover.dismissImmediate();
    playDelete();

    if (motionMode !== 'off') {
      if (arcade) spawnDeleteForElement(cardMeasureRef.current);
      setVaporizing(true);
      if (arcade && fxDeskJolt) {
        triggerVacuumImplosion(link.id, link.collectionId);
      }
      await new Promise((resolve) =>
        setTimeout(resolve, isReduced ? 115 : 145),
      );
    }

    const deleted = await stashRepo.deleteLink(snapshot.id);
    if (!deleted) {
      setVaporizing(false);
      return;
    }

    showDeletedLinkToast(snapshot, {
      soundEffects,
      motionMode,
      fxDeskJolt,
    });
  };

  const { animate: resolvedAnimate, transition: resolvedTransition } =
    resolveLinkCardMotion({
      vaporizing,
      isHighlighted: false,
      isSettling,
      arcade,
      tactile,
      reduced: isReduced,
      cascadeActive,
      index,
      neighborJolt,
    });

  const cardAnimate = hover.overlayPresent
    ? { opacity: 0, scale: 1, x: 0, y: 0, rotate: 0 }
    : hover.contractPulse
      ? { opacity: 1, scale: [0.985, 1], x: 0, y: 0, rotate: 0 }
      : resolvedAnimate;

  const cardTransition = hover.overlayPresent
    ? { duration: 0 }
    : hover.contractPulse
      ? { duration: 0.12, ease: [0.22, 1, 0.36, 1] as const }
      : resolvedTransition;

  const displayTitle = link.title.trim() || 'Note';
  const hasBody = link.note.trim().length > 0;
  const cardPadding = isMicro
    ? 'px-2.5 py-2'
    : isCompact
      ? 'px-3 py-2.5'
      : 'p-3.5';

  return (
    <div
      ref={setOuterSlotRef}
      data-link-id={link.id}
      data-dnd-card-surface="true"
      data-vfx-occluder="true"
      className="relative h-full min-w-0"
      onPointerEnter={hover.handleCardPointerEnter}
      onPointerLeave={hover.handleCardPointerLeave}
    >
      {showInsertBefore && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-0.5 -left-2 z-20 w-1 rounded-full bg-accent shadow-[0_0_10px_var(--stash-accent)]"
        />
      )}

      {isDragging ? (
        <div
          aria-hidden="true"
          className={cn(
            'h-full rounded-card border-2 border-dashed border-accent/60 bg-accent/[0.06]',
            isMicro
              ? 'min-h-[60px]'
              : isCompact
                ? 'min-h-[84px]'
                : 'min-h-[108px]',
          )}
        />
      ) : (
        <div ref={cardMeasureRef} className="relative h-full">
          <DropSparks
            active={tactile && isSettling}
            arcade={arcade}
            burstKey={settledBurstKey}
          />
          <DeleteVaporPuff
            active={motionMode !== 'off' && vaporizing}
            arcade={arcade}
          />

          {isKeyboardFocused && tactile && (
            <motion.div
              layoutId="stash-kbd-spotlight"
              transition={TACTILE_SPRING}
              aria-hidden="true"
              className="pointer-events-none absolute -inset-[2px] z-[18] rounded-[calc(var(--stash-radius-card)+2px)] border-2 border-accent shadow-[0_0_18px_-3px_color-mix(in_srgb,var(--stash-accent)_68%,transparent)]"
            />
          )}

          {/* Resting Grid Card (hidden at opacity-0 while portal sits directly above it) */}
          <motion.div
            initial={
              isSettling && arcade
                ? { opacity: 1, scale: 1.08, y: -4 }
                : cascadeActive && arcade
                  ? { opacity: 0, y: 16, x: -10, rotate: -2.5, scale: 0.94 }
                  : cascadeActive && tactile
                    ? { opacity: 0, y: 10, scale: 0.97 }
                    : false
            }
            animate={cardAnimate}
            transition={cardTransition}
            onClick={handleCardClick}
            onContextMenu={(e) => {
              e.preventDefault();
              hover.dismissImmediate();
              openEditLink(link);
            }}
            className={cn(
              'group relative z-[1] flex h-full select-none flex-col overflow-hidden rounded-card border border-hairline bg-[color-mix(in_srgb,var(--stash-card)_94%,var(--stash-accent)_4%)] transition-[background-color,border-color] hover:border-border',
              cardPadding,
              !dragDisabled && 'cursor-grab active:cursor-grabbing',
              isSelected &&
                'border-accent bg-accent/[0.11] ring-2 ring-accent/70',
              isDropTarget && 'border-accent/65 ring-1 ring-accent/35',
              isChecked &&
                !hover.overlayPresent &&
                'opacity-65 hover:opacity-95',
              isKeyboardFocused &&
                !tactile &&
                'border-accent ring-2 ring-accent/75 ring-offset-2 ring-offset-canvas',
            )}
          >
            <div className="flex h-full flex-col">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-0 w-[2.5px] rounded-r-full opacity-75"
                style={{
                  backgroundColor: `color-mix(in srgb, ${accentColor} 65%, transparent)`,
                }}
              />

              {isStarred && <StarredCardAccents viewMode={viewMode} />}
              <StarShimmerOverlay
                active={isStarFlashing && tactile && fxAmbientWaves}
                arcade={arcade}
              />

              <div className="flex items-center gap-1.5 pl-1">
                <StickyNote
                  className="h-3.5 w-3.5 shrink-0 text-accent/80"
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate font-semibold text-fg',
                    isMicro ? 'text-xs' : 'text-[13px]',
                  )}
                >
                  <HighlightText text={displayTitle} query={searchQuery} />
                </span>
              </div>

              {hasBody && (
                <div
                  className={cn(
                    'relative mt-1.5 flex-1 overflow-hidden pl-1',
                    isMicro
                      ? 'max-h-[2.4rem]'
                      : isCompact
                        ? 'max-h-[3.4rem]'
                        : 'max-h-[4.2rem]',
                  )}
                >
                  <MiniMarkdown
                    content={link.note}
                    compact
                    interactive={false}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[color-mix(in_srgb,var(--stash-card)_94%,var(--stash-accent)_4%)] to-transparent"
                  />
                </div>
              )}

              {!isMicro && visibleTags.length > 0 && (
                <div className="mt-1.5 pl-1">
                  <CardTagsRow
                    visibleTags={visibleTags}
                    hiddenTagCount={hiddenTagCount}
                    seenTags={seenTagsRef.current}
                    tactile={tactile}
                    arcade={arcade}
                    isCompact={isCompact}
                  />
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Portaled Warframe Mod Overlay stays mounted during active drag so handleRef never drops */}
      <NoteCardOverlay
        open={hover.isOverlayOpen}
        hiddenForDrag={hover.isDragGhostHidden}
        anchorRect={hover.anchorRect}
        dragHandleRef={handleRef}
        dragDisabled={dragDisabled}
        density={density}
        link={link}
        displayTitle={displayTitle}
        searchQuery={searchQuery}
        accentColor={accentColor}
        isStarred={isStarred}
        hasBody={hasBody}
        arcade={arcade}
        fxHoverSheen={fxHoverSheen}
        isOff={isOff}
        isReduced={isReduced}
        motionMode={motionMode}
        soundEffects={soundEffects}
        onOverlayPointerEnter={hover.handleOverlayPointerEnter}
        onOverlayPointerLeave={hover.handleOverlayPointerLeave}
        onDismissImmediate={hover.dismissImmediate}
        onDismissWithSettle={hover.dismissWithSettle}
        onExitComplete={hover.handleOverlayExitComplete}
        onEdit={(e) => {
          e.stopPropagation();
          hover.dismissImmediate();
          openEditLink(link);
        }}
        onToggleStar={(e) => void handleToggleStar(e)}
        onDelete={(e) => void handleQuickDelete(e)}
        onToggleChecklist={handleToggleChecklist}
      />
    </div>
  );
});
