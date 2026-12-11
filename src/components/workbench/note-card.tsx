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
import { useCardFocus } from '@/hooks/use-card-keys';
import { useNoteCardHover } from '@/hooks/use-note-card-hover';
import { playDelete, playTagPop, playUncheck } from '@/lib/audio/foley';
import {
  isArcadeMotion,
  isTactileMotion,
  resolveCardInitialPose,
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
  /**
   * Notes Space: show as much note text as an attached card note shows, at
   * the same text size, so both card kinds line up in one grid.
   */
  deepPreview?: boolean;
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
  fxAmbientWaves = true,
  soundEffects,
  cascadeActive,
  viewMode = 'compact',
  deepPreview = false,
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
  const [inlineEditing, setInlineEditing] = useState(false);
  const outerElRef = useRef<HTMLLIElement | null>(null);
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
    lockedOpen: inlineEditing,
  });

  // Keep @dnd-kit's active handleRef on the persistent outer grid slot whenever
  // the portaled overlay is closed, so fast collapsed drags never unmount handleRef.
  useEffect(() => {
    if (!hover.overlayPresent && outerElRef.current) {
      handleRef(outerElRef.current);
    }
  }, [handleRef, hover.overlayPresent]);

  const setOuterSlotRef = useCallback(
    (el: HTMLLIElement | null) => {
      outerElRef.current = el;
      ref(el);
    },
    [ref],
  );

  const isSettling = motionMode !== 'off' && settledBurstKey > 0;
  const isStarred = Boolean(link.starred);
  const isChecked = Boolean(link.checked);
  const isMicro = density === 'micro';
  const isCompact = density === 'compact';
  const visibleTags = link.tags.slice(0, 3);
  const hiddenTagCount = Math.max(0, link.tags.length - visibleTags.length);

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
    if (nextChecked) playTagPop(soundEffects, motionMode);
    else playUncheck(soundEffects);
    void stashRepo.setChecklistLine(link.id, 'note', lineIndex, nextChecked);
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

  const handleSaveInlineEdit = async (nextTitle: string, nextBody: string) => {
    setInlineEditing(false);
    const trimmedTitle = nextTitle.trim();
    const trimmedBody = nextBody.trim();
    if (trimmedTitle !== link.title || trimmedBody !== link.note) {
      await stashRepo.updateLink(link.id, {
        title: trimmedTitle,
        note: trimmedBody,
      });
    }
  };

  const { animate: cardAnimate, transition: cardTransition } =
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

  const displayTitle = link.title.trim() || 'Note';
  const cardFocus = useCardFocus(link.id);
  const hasBody = link.note.trim().length > 0;
  // Deep preview (Notes Space) copies the attached card-note layout: a header
  // strip plus a padded body, so both card kinds look the same in one grid.
  const cardPadding = deepPreview
    ? ''
    : isMicro
      ? 'px-2.5 py-2'
      : isCompact
        ? 'px-3 py-2.5'
        : 'p-3.5';

  return (
    <li
      ref={setOuterSlotRef}
      // The board's roving Tab stop and a list item, so the drag library adds
      // neither tabindex=0 nor role=button (spec 002). Enter opens the note.
      aria-label={displayTitle}
      // biome-ignore lint/a11y/noRedundantRoles: without it dnd-kit sets role=button
      role="listitem"
      {...cardFocus}
      data-link-id={link.id}
      data-dnd-card-surface="true"
      data-vfx-occluder="true"
      className="relative h-full min-w-0 rounded-card"
      onPointerEnter={hover.handleCardPointerEnter}
      onPointerLeave={hover.handleCardPointerLeave}
    >
      {showInsertBefore && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-0.5 -left-2 z-20 w-1 rounded-full bg-accent shadow-[0_0_10px_var(--stash-accent)]"
        />
      )}

      {isDragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-card border-2 border-dashed border-accent/60 bg-accent/[0.06]"
        />
      )}
      <div
        ref={cardMeasureRef}
        className={cn(
          'relative h-full',
          isDragging && 'invisible pointer-events-none',
        )}
      >
        <DropSparks
          active={isSettling}
          arcade={arcade}
          motionMode={motionMode}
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

        {/* Resting Grid Card — stays visibly painted behind the opaque portal so exit never blinks */}
        <motion.div
          initial={resolveCardInitialPose({
            isSettling,
            arcade,
            tactile,
            reduced: isReduced,
            cascadeActive,
          })}
          animate={cardAnimate}
          transition={cardTransition}
          onClick={handleCardClick}
          onContextMenu={(e) => {
            e.preventDefault();
            hover.dismissImmediate();
            openEditLink(link);
          }}
          className={cn(
            'stash-card-lift group relative z-[1] flex h-full select-none flex-col overflow-hidden rounded-card border border-hairline bg-card',
            cardPadding,
            !dragDisabled && 'cursor-grab active:cursor-grabbing',
            isSelected &&
              'border-accent bg-accent/[0.11] ring-2 ring-accent/70',
            isDropTarget && 'border-accent/65 ring-1 ring-accent/35',
            isChecked && !hover.overlayPresent && 'opacity-65 hover:opacity-95',
            isKeyboardFocused &&
              !tactile &&
              'border-accent ring-2 ring-accent/75 ring-offset-2 ring-offset-canvas',
          )}
        >
          <div className="flex h-full flex-col">
            {isStarred && <StarredCardAccents viewMode={viewMode} />}
            <StarShimmerOverlay
              active={isStarFlashing && tactile && fxAmbientWaves}
              arcade={arcade}
            />

            <div
              className={cn(
                'flex items-center gap-1.5',
                deepPreview &&
                  'border-b border-hairline/80 bg-panel/65 px-2.5 py-1.5',
              )}
            >
              <StickyNote
                className="h-3.5 w-3.5 shrink-0 text-fg-muted"
                aria-hidden="true"
              />
              <span
                className={cn(
                  // Same title style as link cards, on the board and in the Notes Space.
                  'min-w-0 flex-1 truncate font-medium text-fg',
                  isMicro ? 'text-body' : 'text-title',
                )}
              >
                <HighlightText text={displayTitle} query={searchQuery} />
              </span>
            </div>

            {hasBody && (
              <div
                className={cn(
                  // A soft fade (not a hard cut) shows the note goes on.
                  'relative flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,black_50%,transparent)]',
                  // Deep sizes match an attached card note's body exactly.
                  deepPreview
                    ? isMicro
                      ? 'max-h-[4.2rem] px-2.5 py-2'
                      : isCompact
                        ? 'max-h-[5.5rem] px-3 py-2'
                        : 'max-h-[7rem] px-3 py-2.5'
                    : isMicro
                      ? 'mt-1.5 max-h-[2.4rem]'
                      : isCompact
                        ? 'mt-1.5 max-h-[3.4rem]'
                        : 'mt-1.5 max-h-[4.2rem]',
                )}
              >
                <MiniMarkdown
                  content={link.note}
                  compact={!deepPreview}
                  interactive={false}
                />
              </div>
            )}

            {!isMicro && visibleTags.length > 0 && (
              <div className={deepPreview ? 'px-3 pb-2' : 'mt-1.5'}>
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

      {/* Portaled downward-expanding overlay stays mounted during active drag so handleRef never drops */}
      <NoteCardOverlay
        open={hover.isOverlayOpen}
        hiddenForDrag={hover.isDragGhostHidden}
        skipEnterAnim={hover.skipEnterAnim}
        editing={inlineEditing}
        anchorRect={hover.anchorRect}
        dragHandleRef={handleRef}
        dragDisabled={dragDisabled}
        density={density}
        link={link}
        displayTitle={displayTitle}
        searchQuery={searchQuery}
        isStarred={isStarred}
        hasBody={hasBody}
        isOff={isOff}
        isReduced={isReduced}
        motionMode={motionMode}
        soundEffects={soundEffects}
        onOverlayPointerEnter={hover.handleOverlayPointerEnter}
        onOverlayPointerLeave={hover.handleOverlayPointerLeave}
        onDismissImmediate={() => {
          setInlineEditing(false);
          hover.dismissImmediate();
        }}
        onDismissWithSettle={() => {
          setInlineEditing(false);
          hover.dismissWithSettle();
        }}
        onExitComplete={hover.handleOverlayExitComplete}
        onStartInlineEdit={() => setInlineEditing(true)}
        onSaveInlineEdit={(nextTitle, nextBody) =>
          void handleSaveInlineEdit(nextTitle, nextBody)
        }
        onCancelInlineEdit={() => setInlineEditing(false)}
        onOpenFullModal={() => {
          setInlineEditing(false);
          hover.dismissImmediate();
          openEditLink(link);
        }}
        onToggleStar={(e) => void handleToggleStar(e)}
        onDelete={(e) => {
          setInlineEditing(false);
          void handleQuickDelete(e);
        }}
        onToggleChecklist={handleToggleChecklist}
      />
    </li>
  );
});
