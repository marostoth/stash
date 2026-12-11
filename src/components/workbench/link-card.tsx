import { useSortable } from '@dnd-kit/react/sortable';
import { motion } from 'motion/react';
import { memo, useEffect, useRef, useState } from 'react';
import { CoverCardBanner } from '@/components/CoverCardBanner';
import { LinkFavicon } from '@/components/LinkFavicon';
import {
  CardActionDrawer,
  useActionDrawerHover,
} from '@/components/workbench/card-action-drawer';
import {
  CardTagsRow,
  DeleteVaporPuff,
  resolveLinkCardMotion,
  StarredCardAccents,
  StarShimmerOverlay,
  useNeighborJolt,
} from '@/components/workbench/card-effects';
import { LinkCardMotionShell } from '@/components/workbench/card-foil-wrapper';
import { CardMoveMenu } from '@/components/workbench/card-move-menu';
import { CardNotePopover } from '@/components/workbench/card-note-popover';
import { DropSparks } from '@/components/workbench/drop-sparks';
import { LINK_CARD_KEYSHORTCUTS } from '@/config/card-keys';
import type { ReorderBlock } from '@/config/card-move';
import { useCardFocus, useCardKeyDown } from '@/hooks/use-card-keys';
import { useCardMove } from '@/hooks/use-card-move';
import { useLinkCardActions } from '@/hooks/use-link-card-actions';
import {
  isArcadeMotion,
  isTactileMotion,
  resolveCardFoilEnabled,
  resolveCardHoverMotion,
  resolveCardInitialPose,
  TACTILE_SPRING,
} from '@/lib/motion/presets';
import type {
  CardDensity,
  CollectionViewMode,
  LinkItem,
  MotionMode,
} from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { HighlightText } from '@/lib/utils/highlight-match';
import { extractDomain, toSafeHref } from '@/lib/utils/url';
import { useFxStore } from '@/store/fx-store';
import { useSelectionStore } from '@/store/selection-store';
import { useUiStore } from '@/store/ui-store';

interface LinkCardProps {
  link: LinkItem;
  index: number;
  showInsertBefore?: boolean;
  openInNewTab: boolean;
  density: CardDensity;
  dragDisabled: boolean;
  motionMode: MotionMode;
  fxDeskJolt?: boolean;
  fxHoverSheen?: boolean;
  fxAmbientWaves?: boolean;
  soundEffects: boolean;
  cascadeActive: boolean;
  wakeWaveActive?: boolean;
  hoverPreviews: boolean;
  viewMode?: CollectionViewMode;
  collectionTint?: string;
  /** For the move menu and what screen readers hear after a move (spec 003). */
  collectionName: string;
  moveBlock: ReorderBlock | null;
}

export const LinkCard = memo(function LinkCard({
  link,
  index,
  showInsertBefore = false,
  openInNewTab,
  density,
  dragDisabled,
  motionMode,
  fxDeskJolt = true,
  fxHoverSheen = true,
  fxAmbientWaves = true,
  soundEffects,
  cascadeActive,
  wakeWaveActive = false,
  hoverPreviews,
  viewMode = 'compact',
  collectionTint,
  collectionName,
  moveBlock,
}: LinkCardProps) {
  const { openEditLink, schedulePreview, dismissPreview } =
    useUiStore.getState();
  const isHighlighted = useUiStore((s) => s.highlightedLinkId === link.id);
  const isLocated = useUiStore((s) => s.locatedLinkId === link.id);
  const settledBurstKey = useUiStore((s) =>
    s.settledLinkId === link.id ? s.settledSeq : 0,
  );
  const isTagging = useUiStore((s) => s.taggingLinkIds.includes(link.id));
  const isKeyboardFocused = useUiStore(
    (s) => s.keyboardFocusedLinkId === link.id,
  );
  const searchQuery = useUiStore((s) => s.searchQuery);
  const isStarFlashing = useFxStore((s) => s.starFlashLinkId === link.id);
  const isSelected = useSelectionStore((s) => s.selectedIds.includes(link.id));

  const [vaporizing, setVaporizing] = useState(false);
  const [cardHovered, setCardHovered] = useState(false);
  const [notePopoverOpen, setNotePopoverOpen] = useState(false);
  const [noteOpenSignal, setNoteOpenSignal] = useState(0);
  const [moveMenuOpen, setMoveMenuOpen] = useState(false);
  const cardMeasureRef = useRef<HTMLDivElement | null>(null);

  // Track previously rendered tags so only newly arriving AI tags pop in
  const seenTagsRef = useRef<Set<string>>(new Set(link.tags));
  useEffect(() => {
    for (const tag of link.tags) {
      seenTagsRef.current.add(tag);
    }
  }, [link.tags]);

  const { ref, isDragging, isDropTarget } = useSortable({
    id: `link:${link.id}`,
    type: 'link',
    accept: ['link', 'open-tab'],
    group: link.collectionId,
    index,
    disabled: dragDisabled || notePopoverOpen || moveMenuOpen,
    data: {
      kind: 'link',
      link,
      collectionId: link.collectionId,
      index,
    },
  });

  const arcade = isArcadeMotion(motionMode);
  const tactile = isTactileMotion(motionMode);
  const hoverTiltActive = resolveCardFoilEnabled(motionMode, fxHoverSheen);
  const { whileHover: cardWhileHover, whileTap: cardWhileTap } =
    resolveCardHoverMotion(motionMode, vaporizing);
  const neighborJolt = useNeighborJolt(
    cardMeasureRef,
    link.id,
    link.collectionId,
    arcade && fxDeskJolt && !isDragging,
  );
  const isSettling = motionMode !== 'off' && settledBurstKey > 0;
  const domain = extractDomain(link.url);

  const isStarred = Boolean(link.starred);
  const isChecked = Boolean(link.checked);
  const isMicro = density === 'micro';
  const isCompact = density === 'compact';
  const showNote = density === 'comfortable' && Boolean(link.note);
  const visibleTags = link.tags.slice(0, 3);
  const showTags = !isMicro && visibleTags.length > 0;
  const hiddenTagCount = Math.max(0, link.tags.length - visibleTags.length);
  const cardPadding = isMicro
    ? 'gap-1 px-2.5 py-2'
    : isCompact
      ? 'gap-1.5 px-3 py-2.5'
      : 'gap-2.5 p-4';

  const handleBodyPointerEnter = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (!hoverPreviews || isDragging) return;
    const { top, right, bottom, left, width, height } =
      e.currentTarget.getBoundingClientRect();
    schedulePreview({
      id: `link:${link.id}`,
      url: link.url,
      title: link.title,
      note: link.note || undefined,
      tags: link.tags,
      faviconUrl: link.faviconUrl,
      anchor: { top, right, bottom, left, width, height },
      preferredSide: 'bottom',
    });
  };

  const {
    handleOpen,
    handleToggleStar,
    handleToggleChecked,
    handleQuickDelete,
  } = useLinkCardActions({
    link,
    motionMode,
    soundEffects,
    fxDeskJolt,
    fxAmbientWaves,
    cardMeasureRef,
    vaporizing,
    setVaporizing,
  });

  const { animate: cardAnimate, transition: cardTransition } =
    resolveLinkCardMotion({
      vaporizing,
      isHighlighted,
      isSettling,
      arcade,
      tactile,
      reduced: motionMode === 'reduced',
      cascadeActive,
      index,
      neighborJolt,
    });

  const drawerHover = useActionDrawerHover(dismissPreview);
  const cardFocus = useCardFocus(link.id);
  const move = useCardMove(link.id, collectionName, moveBlock);
  const handleCardKeyDown = useCardKeyDown(
    link.id,
    {
      star: () => void handleToggleStar(),
      done: () => void handleToggleChecked(),
      edit: () => openEditLink(link),
      note: () => setNoteOpenSignal((n) => n + 1),
      delete: () => void handleQuickDelete(),
      move: () => setMoveMenuOpen(true),
    },
    (direction) => void move.step(direction),
  );
  const stateText = [isStarred && 'starred', isChecked && 'done']
    .filter(Boolean)
    .join(', ');
  const wakeDelayMs = Math.min(index, 14) * 62;

  return (
    /* Direct CSS grid child — strictly owns @dnd-kit/react ref & transforms (never wrap in another div!) */
    <li
      ref={ref}
      data-link-id={link.id}
      data-tour="card-actions"
      // dnd-kit adds tabindex=0 and role=button unless set: the board has one
      // roving Tab stop (the link), and a list item holds no buttons (spec 002).
      tabIndex={-1}
      // biome-ignore lint/a11y/noRedundantRoles: without it dnd-kit sets role=button
      role="listitem"
      className="relative h-full"
    >
      {showInsertBefore && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-2 inset-y-1 z-20 w-1 rounded-full bg-accent shadow-[0_0_8px_var(--stash-accent)]"
        />
      )}
      {isDragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-card border border-dashed border-accent/55 bg-panel/35"
        />
      )}
      <div
        ref={cardMeasureRef}
        data-vfx-occluder={isDragging ? undefined : 'true'}
        className={cn(
          'relative h-full rounded-card',
          isDragging && 'invisible pointer-events-none',
          wakeWaveActive && fxAmbientWaves && tactile && 'stash-wake-ignition',
        )}
        style={
          wakeWaveActive && fxAmbientWaves && tactile
            ? { animationDelay: `${wakeDelayMs}ms` }
            : undefined
        }
      >
        {/* Perimeter-only drop contact ring & delete rim flash */}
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

        {/* Gliding keyboard navigation spotlight frame */}
        {isKeyboardFocused && tactile && (
          <motion.div
            layoutId="stash-kbd-spotlight"
            transition={TACTILE_SPRING}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[2px] z-[18] rounded-[calc(var(--stash-radius-card)+2px)] border-2 border-accent shadow-[0_0_18px_-3px_color-mix(in_srgb,var(--stash-accent)_68%,transparent)]"
          />
        )}

        <LinkCardMotionShell
          hoverTiltActive={hoverTiltActive}
          arcade={arcade}
          isDragging={isDragging}
          initial={resolveCardInitialPose({
            isSettling,
            arcade,
            tactile,
            reduced: motionMode === 'reduced',
            cascadeActive,
          })}
          animate={cardAnimate}
          whileHover={cardWhileHover}
          whileTap={cardWhileTap}
          transition={cardTransition}
          onCardPointerMove={() => {
            if (!cardHovered) setCardHovered(true);
            drawerHover.handleCardPointerMove();
          }}
          onCardPointerLeave={() => {
            setCardHovered(false);
            drawerHover.handleCardPointerLeave();
          }}
          className={cn(
            'stash-card-lift group relative z-[1] h-full rounded-card border border-hairline bg-card hover:bg-card-hover',
            isSelected &&
              'border-accent bg-accent/[0.11] ring-2 ring-accent/70',
            !dragDisabled && 'cursor-grab active:cursor-grabbing',
            isDropTarget && 'border-accent/65 ring-1 ring-accent/35',
            isKeyboardFocused &&
              !tactile &&
              'border-accent ring-2 ring-accent/75 ring-offset-2 ring-offset-canvas',
            isHighlighted && !arcade && 'stash-duplicate-pulse',
            isHighlighted && arcade && 'border-danger ring-2 ring-danger/45',
            isLocated && 'stash-locate-ring border-accent',
            isTagging && arcade && 'border-accent/65',
          )}
        >
          {isStarred && <StarredCardAccents viewMode={viewMode} />}

          {/* Star pop shimmer sweep + Arcade micro-burst */}
          <StarShimmerOverlay
            active={isStarFlashing && tactile && fxAmbientWaves}
            arcade={arcade}
          />

          {/* Arcade live AI phosphor scan beam while Gemini Nano is tagging */}
          {arcade && isTagging && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-card"
            >
              <div className="stash-phosphor-scan-beam absolute inset-y-0 w-1/2" />
            </div>
          )}

          <a
            href={toSafeHref(link.url)}
            draggable={false}
            target={openInNewTab ? '_blank' : '_self'}
            rel={openInNewTab ? 'noopener noreferrer' : undefined}
            {...cardFocus}
            onKeyDown={handleCardKeyDown}
            aria-keyshortcuts={LINK_CARD_KEYSHORTCUTS}
            onClick={handleOpen}
            onPointerEnter={handleBodyPointerEnter}
            onPointerLeave={dismissPreview}
            className={cn(
              'relative z-[1] flex h-full flex-col overflow-hidden rounded-card',
              viewMode === 'cover' ? 'p-0' : cardPadding,
            )}
          >
            {viewMode === 'cover' ? (
              <CoverCardBanner
                url={link.url}
                title={link.title}
                faviconUrl={link.faviconUrl}
                collectionTint={collectionTint}
              />
            ) : null}

            <div
              className={cn(
                'flex flex-1 flex-col',
                isMicro ? 'gap-1' : isCompact ? 'gap-1.5' : 'gap-2',
                viewMode === 'cover' &&
                  (isMicro || isCompact ? 'px-2.5 py-2' : 'p-3'),
              )}
            >
              <div
                className={cn(
                  'flex items-start pr-6',
                  isMicro ? 'gap-2' : 'gap-2.5',
                )}
              >
                <div
                  className={cn(
                    'flex shrink-0 items-center justify-center overflow-hidden rounded-control bg-panel',
                    isMicro ? 'h-6 w-6' : 'h-7 w-7',
                  )}
                >
                  <LinkFavicon
                    url={link.url}
                    faviconUrl={link.faviconUrl}
                    size={isMicro ? 'sm' : 'md'}
                  />
                </div>

                {/* Top padding centres the first 20px title line on the icon box. */}
                <div
                  className={cn('min-w-0 flex-1', isMicro ? 'pt-0.5' : 'pt-1')}
                >
                  <div
                    className={cn(
                      'font-medium',
                      isChecked
                        ? 'text-fg-muted line-through decoration-fg-muted/70'
                        : 'text-fg',
                      isMicro
                        ? 'truncate text-body'
                        : 'line-clamp-2 text-title',
                    )}
                  >
                    <HighlightText text={link.title} query={searchQuery} />
                  </div>
                  <div className="mt-0.5 truncate tabular-nums text-meta text-fg-muted">
                    <HighlightText text={domain} query={searchQuery} />
                    {stateText && (
                      <span className="sr-only">, {stateText}</span>
                    )}
                  </div>
                </div>
              </div>

              {showNote && (
                <p className="line-clamp-1 text-ui text-fg-muted">
                  <HighlightText text={link.note} query={searchQuery} />
                </p>
              )}

              {showTags && (
                <CardTagsRow
                  visibleTags={visibleTags}
                  hiddenTagCount={hiddenTagCount}
                  seenTags={seenTagsRef.current}
                  tactile={tactile}
                  arcade={arcade}
                  isCompact={isCompact}
                />
              )}
            </div>
          </a>

          <CardActionDrawer
            linkTitle={link.title}
            starred={isStarred}
            checked={isChecked}
            motionMode={motionMode}
            drawer={drawerHover}
            onToggleChecked={() => void handleToggleChecked()}
            onToggleStar={() => void handleToggleStar()}
            onEdit={() => openEditLink(link)}
            onDelete={() => void handleQuickDelete()}
            onMove={() => setMoveMenuOpen(true)}
          />

          <CardMoveMenu
            linkId={link.id}
            collectionId={link.collectionId}
            open={moveMenuOpen}
            onOpenChange={(open) => {
              setMoveMenuOpen(open);
              if (open) dismissPreview();
            }}
            block={moveBlock}
            onStep={(direction) => void move.step(direction)}
            onMoveTo={(id) => void move.moveTo(id)}
          />

          <CardNotePopover
            link={link}
            keyboardOpenSignal={noteOpenSignal}
            cardHovered={cardHovered && !isDragging}
            soundEffects={soundEffects}
            motionMode={motionMode}
            onPopoverOpenChange={(open) => {
              setNotePopoverOpen(open);
              if (open) dismissPreview();
            }}
          />
        </LinkCardMotionShell>
      </div>
    </li>
  );
});
