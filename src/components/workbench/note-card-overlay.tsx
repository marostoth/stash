import { Check, Copy, Pencil, Star, StickyNote, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type * as React from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { LinkCardMotionShell } from '@/components/workbench/card-foil-wrapper';
import { playTagPop } from '@/lib/audio/foley';
import type { CardDensity, LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { HighlightText } from '@/lib/utils/highlight-match';

export interface NoteAnchorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface NoteCardOverlayProps {
  open: boolean;
  hiddenForDrag: boolean;
  anchorRect: NoteAnchorRect | null;
  dragHandleRef: (element: Element | null) => void;
  dragDisabled: boolean;
  density: CardDensity;
  link: LinkItem;
  displayTitle: string;
  searchQuery: string;
  accentColor: string;
  isStarred: boolean;
  hasBody: boolean;
  arcade: boolean;
  fxHoverSheen: boolean;
  isOff: boolean;
  isReduced: boolean;
  motionMode: MotionMode;
  soundEffects: boolean;
  onOverlayPointerEnter: () => void;
  onOverlayPointerLeave: () => void;
  onDismissImmediate: () => void;
  onDismissWithSettle: () => void;
  onExitComplete: () => void;
  onEdit: (event: React.MouseEvent) => void;
  onToggleStar: (event: React.MouseEvent) => void;
  onDelete: (event: React.MouseEvent) => void;
  onToggleChecklist: (lineIndex: number, nextChecked: boolean) => void;
}

interface ExpansionMetrics {
  expandedHeight: number;
  deltaY: number;
  needsScroll: boolean;
}

const SAFE_TOP_PX = 64;
const SAFE_BOTTOM_MARGIN_PX = 16;

function computeExpansionMetrics(
  anchor: NoteAnchorRect,
  naturalContentHeight: number,
): ExpansionMetrics {
  const vh = window.innerHeight;
  const restTop = Math.round(anchor.top);
  const restHeight = Math.round(anchor.height);
  const maxAllowedHeight = Math.max(restHeight, vh - SAFE_TOP_PX - 24);
  // +2px accounts for the 1px top and 1px bottom border of the card shell
  const totalNaturalHeight = Math.ceil(naturalContentHeight + 2);
  const expandedHeight = Math.round(
    Math.max(restHeight, Math.min(totalNaturalHeight, maxAllowedHeight)),
  );
  const needsScroll = totalNaturalHeight > maxAllowedHeight;

  const centerY = restTop + restHeight / 2;
  const rawTop = centerY - expandedHeight / 2;
  const maxTop = Math.max(
    SAFE_TOP_PX,
    vh - expandedHeight - SAFE_BOTTOM_MARGIN_PX,
  );
  const targetTop = Math.round(Math.max(SAFE_TOP_PX, Math.min(rawTop, maxTop)));
  const deltaY = Math.round(targetTop - restTop);

  return { expandedHeight, deltaY, needsScroll };
}

/**
 * Framed Warframe Mod-style portaled overlay (`createPortal` -> `document.body`, `z-50`).
 * Anchors at exact integer resting card geometry (`left`, `top`, `width`, `height`) and
 * animates `y` + `height` (at native `scale: 1`) directly on the bordered, opaque,
 * `overflow-hidden` card shell so all 4 borders, rounded corners, and text stay
 * razor-sharp on every frame with zero text teleportation or bleed-through.
 */
export function NoteCardOverlay({
  open,
  hiddenForDrag,
  anchorRect,
  dragHandleRef,
  dragDisabled,
  density,
  link,
  displayTitle,
  searchQuery,
  accentColor,
  isStarred,
  hasBody,
  arcade,
  fxHoverSheen,
  isOff,
  isReduced,
  motionMode,
  soundEffects,
  onOverlayPointerEnter,
  onOverlayPointerLeave,
  onDismissImmediate,
  onDismissWithSettle,
  onExitComplete,
  onEdit,
  onToggleStar,
  onDelete,
  onToggleChecklist,
}: NoteCardOverlayProps) {
  const portalBoxRef = useRef<HTMLDivElement | null>(null);
  const contentMeasureRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<ExpansionMetrics | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setPortalBoxRef = useCallback(
    (el: HTMLDivElement | null) => {
      portalBoxRef.current = el;
      dragHandleRef(el);
    },
    [dragHandleRef],
  );

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Measure unconstrained inner content height synchronously before paint
  useLayoutEffect(() => {
    if (!open || !anchorRect) {
      if (!open) setMetrics(null);
      return;
    }
    const el = contentMeasureRef.current;
    const naturalHeight = el
      ? Math.max(el.offsetHeight, el.scrollHeight)
      : anchorRect.height;
    setMetrics(computeExpansionMetrics(anchorRect, naturalHeight));
  }, [anchorRect, open]);

  // Dismiss cleanly on workbench scroll (allowing internal note body scroll) or Escape
  useEffect(() => {
    if (!open || hiddenForDrag) return;

    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (target && portalBoxRef.current?.contains(target)) {
        return;
      }
      onDismissImmediate();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onDismissWithSettle();
      }
    };

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', onDismissImmediate);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', onDismissImmediate);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [hiddenForDrag, onDismissImmediate, onDismissWithSettle, open]);

  const handleCopyNote = async (event: React.MouseEvent) => {
    event.stopPropagation();
    const rawText = link.note.trim() || link.title.trim();
    if (!rawText) return;
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      playTagPop(soundEffects, motionMode);
      toast.success('Copied note');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1400);
    } catch {
      toast.error('Could not copy note');
    }
  };

  if (typeof document === 'undefined') return null;

  const isMicro = density === 'micro';
  const isCompact = density === 'compact';
  const cardPadding = isMicro
    ? 'px-2.5 py-2'
    : isCompact
      ? 'px-3 py-2.5'
      : 'p-3.5';

  const restHeight = Math.round(anchorRect?.height ?? 100);
  const targetHeight = Math.round(metrics?.expandedHeight ?? restHeight);
  const targetDeltaY = Math.round(metrics?.deltaY ?? 0);
  const needsScroll = metrics?.needsScroll ?? false;
  const bodyScrollMaxHeight = Math.max(
    96,
    targetHeight - (link.tags.length > 0 ? 96 : 60),
  );

  const openTransition = isOff
    ? { duration: 0 }
    : isReduced
      ? { duration: 0.1 }
      : { type: 'spring' as const, stiffness: 380, damping: 24, mass: 0.8 };

  const exitState = hiddenForDrag
    ? { opacity: 0, transition: { duration: 0 } }
    : isOff
      ? {
          y: 0,
          height: restHeight,
          transition: { duration: 0 },
        }
      : isReduced
        ? {
            opacity: 0,
            transition: { duration: 0.08 },
          }
        : {
            y: 0,
            height: restHeight,
            opacity: 1,
            transition: { duration: 0.16, ease: [0.4, 0, 0.2, 1] as const },
          };

  return createPortal(
    <AnimatePresence onExitComplete={onExitComplete}>
      {open && anchorRect && (
        <div
          ref={setPortalBoxRef}
          data-dnd-card-surface="true"
          onPointerEnter={onOverlayPointerEnter}
          onPointerLeave={onOverlayPointerLeave}
          style={{
            position: 'fixed',
            top: Math.round(anchorRect.top),
            left: Math.round(anchorRect.left),
            width: Math.round(anchorRect.width),
            opacity: hiddenForDrag ? 0 : 1,
            pointerEvents: hiddenForDrag ? 'none' : 'auto',
          }}
          className={cn(
            'z-50 select-none',
            !dragDisabled && 'cursor-grab active:cursor-grabbing',
          )}
        >
          <LinkCardMotionShell
            hoverTiltActive={arcade && fxHoverSheen && !hiddenForDrag}
            arcade={arcade}
            isDragging={hiddenForDrag}
            settleOnIdleMs={260}
            transformOrigin="center center"
            initial={
              isOff
                ? false
                : isReduced
                  ? {
                      y: targetDeltaY,
                      height: targetHeight,
                      opacity: 0,
                    }
                  : {
                      y: 0,
                      height: restHeight,
                      opacity: 1,
                    }
            }
            animate={
              metrics
                ? {
                    y: targetDeltaY,
                    height: targetHeight,
                    opacity: 1,
                  }
                : {
                    y: 0,
                    height: restHeight,
                    opacity: isReduced ? 0 : 1,
                  }
            }
            exit={exitState}
            whileHover={undefined}
            whileTap={undefined}
            transition={openTransition}
            onCardPointerMove={() => {}}
            onCardPointerLeave={() => {}}
            className="relative overflow-hidden rounded-card border border-accent/55 bg-[var(--stash-card)] shadow-[0_24px_54px_-12px_rgba(0,0,0,0.62),0_0_0_1px_color-mix(in_srgb,var(--stash-accent)_26%,transparent)]"
          >
            {/* Accent Left Spine (matches resting NoteCard alignment) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-2 left-0 z-20 w-[2.5px] rounded-r-full"
              style={{ backgroundColor: accentColor }}
            />

            {/* Unconstrained natural-height wrapper (never h-full / flex-1 / max-h) */}
            <div
              ref={contentMeasureRef}
              className={cn('relative z-10', cardPadding)}
            >
              {/* Title Row + Smoothly Fading Action Buttons */}
              <div className="flex items-center justify-between gap-1.5 pl-1">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <StickyNote
                    className="h-3.5 w-3.5 shrink-0 text-accent"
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

                <motion.div
                  data-dnd-no-drag="true"
                  initial={isOff ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.08 } }}
                  transition={{ duration: 0.14 }}
                  className="-my-1 flex shrink-0 cursor-default items-center gap-0.5"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label={`Copy ${displayTitle}`}
                    title={copied ? 'Copied!' : 'Copy note text'}
                    onClick={(e) => void handleCopyNote(e)}
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-control transition-colors hover:bg-card-hover cursor-pointer',
                      copied ? 'text-accent' : 'text-fg-muted hover:text-fg',
                    )}
                  >
                    {copied ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${displayTitle}`}
                    title="Edit note"
                    onClick={onEdit}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-card-hover hover:text-fg cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={
                      isStarred
                        ? `Unstar ${displayTitle}`
                        : `Star ${displayTitle}`
                    }
                    title={isStarred ? 'Remove star' : 'Star note'}
                    onClick={onToggleStar}
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-control transition-colors hover:bg-card-hover cursor-pointer',
                      isStarred
                        ? 'text-accent'
                        : 'text-fg-muted hover:text-accent',
                    )}
                  >
                    <Star
                      className={cn(
                        'h-3 w-3',
                        isStarred && 'fill-accent text-accent',
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${displayTitle}`}
                    title="Delete (Undo available)"
                    onClick={onDelete}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-danger/15 hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </motion.div>
              </div>

              {/* Interactive Markdown Body (scrolls ONLY if note exceeds viewport height) */}
              <div
                className={cn(
                  'mt-1.5 pl-1',
                  needsScroll && 'overflow-y-auto pr-1',
                )}
                style={
                  needsScroll ? { maxHeight: bodyScrollMaxHeight } : undefined
                }
              >
                {hasBody ? (
                  <MiniMarkdown
                    content={link.note}
                    compact
                    onToggleCheckbox={onToggleChecklist}
                  />
                ) : (
                  <p className="text-xs italic text-fg-muted">
                    Empty note — click Edit to add Markdown text or checklists.
                  </p>
                )}
              </div>

              {link.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1 border-t border-hairline/75 pt-2 pl-1">
                  {link.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-pill border border-hairline bg-[var(--stash-panel)] px-1.5 py-0.25 font-mono text-[10px] text-fg-muted"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </LinkCardMotionShell>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
