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
import { NoteCardInlineEditor } from '@/components/workbench/note-card-inline-editor';
import { NoteCardOverlayReader } from '@/components/workbench/note-card-overlay-reader';
import { playTagPop } from '@/lib/audio/foley';
import type { CardDensity, LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

export interface NoteAnchorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface NoteCardOverlayProps {
  open: boolean;
  hiddenForDrag: boolean;
  editing: boolean;
  anchorRect: NoteAnchorRect | null;
  dragHandleRef: (element: Element | null) => void;
  dragDisabled: boolean;
  density: CardDensity;
  link: LinkItem;
  displayTitle: string;
  searchQuery: string;
  isStarred: boolean;
  hasBody: boolean;
  isOff: boolean;
  isReduced: boolean;
  motionMode: MotionMode;
  soundEffects: boolean;
  onOverlayPointerEnter: () => void;
  onOverlayPointerLeave: () => void;
  onDismissImmediate: () => void;
  onDismissWithSettle: () => void;
  onExitComplete: () => void;
  onStartInlineEdit: () => void;
  onSaveInlineEdit: (title: string, body: string) => void;
  onCancelInlineEdit: () => void;
  onOpenFullModal: () => void;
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

  // Top-anchored downward expansion: keeps header & action buttons stationary.
  // Only shifts upward by the exact overflow if the bottom edge would clip.
  const overflowBottom =
    restTop + expandedHeight - (vh - SAFE_BOTTOM_MARGIN_PX);
  const targetTop =
    overflowBottom > 0
      ? Math.round(Math.max(SAFE_TOP_PX, restTop - overflowBottom))
      : restTop;
  const deltaY = Math.round(targetTop - restTop);

  return { expandedHeight, deltaY, needsScroll };
}

/**
 * Top-anchored, downward-expanding flat 2D portaled overlay (`createPortal` ->
 * `document.body`, `z-50`). Keeps the header & action buttons stationary, renders
 * at native `scale: 1` with zero 3D tilt for razor-sharp Markdown readability,
 * and supports in-place mini Markdown editing directly on the card.
 */
export function NoteCardOverlay({
  open,
  hiddenForDrag,
  editing,
  anchorRect,
  dragHandleRef,
  dragDisabled,
  density,
  link,
  displayTitle,
  searchQuery,
  isStarred,
  hasBody,
  isOff,
  isReduced,
  motionMode,
  soundEffects,
  onOverlayPointerEnter,
  onOverlayPointerLeave,
  onDismissImmediate,
  onDismissWithSettle,
  onExitComplete,
  onStartInlineEdit,
  onSaveInlineEdit,
  onCancelInlineEdit,
  onOpenFullModal,
  onToggleStar,
  onDelete,
  onToggleChecklist,
}: NoteCardOverlayProps) {
  const portalBoxRef = useRef<HTMLDivElement | null>(null);
  const contentMeasureRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<ExpansionMetrics | null>(null);
  const [copied, setCopied] = useState(false);
  const [draftTitle, setDraftTitle] = useState(link.title);
  const [draftBody, setDraftBody] = useState(link.note);
  const draftTitleRef = useRef(draftTitle);
  const draftBodyRef = useRef(draftBody);
  draftTitleRef.current = draftTitle;
  draftBodyRef.current = draftBody;
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setPortalBoxRef = useCallback(
    (el: HTMLDivElement | null) => {
      portalBoxRef.current = el;
      dragHandleRef(el);
    },
    [dragHandleRef],
  );

  // Sync draft whenever inline editing starts or underlying link changes while reading
  useEffect(() => {
    if (!editing) {
      setDraftTitle(link.title);
      setDraftBody(link.note);
    }
  }, [editing, link.note, link.title]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const remeasure = useCallback(() => {
    if (!open || !anchorRect) return;
    const el = contentMeasureRef.current;
    const naturalHeight = el
      ? Math.max(el.offsetHeight, el.scrollHeight)
      : anchorRect.height;
    setMetrics(computeExpansionMetrics(anchorRect, naturalHeight));
  }, [anchorRect, open]);

  // Measure unconstrained inner content height synchronously before paint and on resize
  useLayoutEffect(() => {
    if (!open || !anchorRect) {
      return;
    }
    remeasure();
    const el = contentMeasureRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => remeasure());
    observer.observe(el);
    return () => observer.disconnect();
  }, [anchorRect, open, remeasure]);

  const handlePresenceExitComplete = useCallback(() => {
    setMetrics(null);
    onExitComplete();
  }, [onExitComplete]);

  const commitInlineEdit = useCallback(() => {
    onSaveInlineEdit(draftTitleRef.current, draftBodyRef.current);
  }, [onSaveInlineEdit]);

  // Dismiss on workbench scroll (when reading) or Escape; click-outside auto-saves when editing
  useEffect(() => {
    if (!open || hiddenForDrag) return;

    const handleScroll = (event: Event) => {
      if (editing) return;
      const target = event.target as Node | null;
      if (target && portalBoxRef.current?.contains(target)) {
        return;
      }
      onDismissImmediate();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!editing) return;
      const target = event.target as Node | null;
      if (target && portalBoxRef.current?.contains(target)) {
        return;
      }
      commitInlineEdit();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (editing) {
          commitInlineEdit();
        } else {
          onDismissWithSettle();
        }
      }
    };

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', onDismissImmediate);
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', onDismissImmediate);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [
    commitInlineEdit,
    editing,
    hiddenForDrag,
    onDismissImmediate,
    onDismissWithSettle,
    open,
  ]);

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

  const elevatedShadow = '0 22px 48px -12px rgba(0, 0, 0, 0.62)';
  const flatShadow = '0 0 0 0 rgba(0, 0, 0, 0)';

  const openTransition = isOff
    ? { duration: 0 }
    : isReduced
      ? { duration: 0.1 }
      : { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.78 };

  const exitState = hiddenForDrag
    ? { opacity: 0, transition: { duration: 0 } }
    : isOff
      ? {
          y: 0,
          height: restHeight,
          boxShadow: flatShadow,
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
            boxShadow: flatShadow,
            opacity: 1,
            transition: { duration: 0.15, ease: [0.4, 0, 0.2, 1] as const },
          };

  return createPortal(
    <AnimatePresence onExitComplete={handlePresenceExitComplete}>
      {open && anchorRect && (
        <div
          key="note-overlay-portal"
          ref={setPortalBoxRef}
          data-dnd-card-surface="true"
          data-dnd-no-drag={editing ? 'true' : undefined}
          data-stash-popover-open={editing ? 'true' : undefined}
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
            'z-50',
            editing ? 'select-text' : 'select-none',
            !dragDisabled && !editing && 'cursor-grab active:cursor-grabbing',
          )}
        >
          <motion.div
            style={{ transformOrigin: 'top center' }}
            initial={
              isOff
                ? false
                : isReduced
                  ? {
                      y: targetDeltaY,
                      height: targetHeight,
                      boxShadow: elevatedShadow,
                      opacity: 0,
                    }
                  : {
                      y: 0,
                      height: restHeight,
                      boxShadow: flatShadow,
                      opacity: 1,
                    }
            }
            animate={
              metrics
                ? {
                    y: targetDeltaY,
                    height: targetHeight,
                    boxShadow: elevatedShadow,
                    opacity: 1,
                  }
                : {
                    y: 0,
                    height: restHeight,
                    boxShadow: flatShadow,
                    opacity: isReduced ? 0 : 1,
                  }
            }
            exit={exitState}
            transition={
              editing ? { duration: 0.08, ease: 'easeOut' } : openTransition
            }
            className={cn(
              'relative rounded-card border border-border bg-[var(--stash-card)]',
              editing ? 'overflow-visible' : 'overflow-hidden',
            )}
          >
            {/* Unconstrained natural-height wrapper (never h-full / flex-1 / max-h) */}
            <div
              ref={contentMeasureRef}
              className={cn('relative z-10', cardPadding)}
            >
              {editing ? (
                <NoteCardInlineEditor
                  title={draftTitle}
                  body={draftBody}
                  onChangeTitle={setDraftTitle}
                  onChangeBody={setDraftBody}
                  onSave={commitInlineEdit}
                  onCancel={onCancelInlineEdit}
                  onOpenFullModal={onOpenFullModal}
                />
              ) : (
                <NoteCardOverlayReader
                  link={link}
                  displayTitle={displayTitle}
                  searchQuery={searchQuery}
                  isMicro={isMicro}
                  isStarred={isStarred}
                  hasBody={hasBody}
                  isOff={isOff}
                  copied={copied}
                  needsScroll={needsScroll}
                  bodyScrollMaxHeight={bodyScrollMaxHeight}
                  onCopy={(e) => void handleCopyNote(e)}
                  onStartInlineEdit={onStartInlineEdit}
                  onToggleStar={onToggleStar}
                  onDelete={onDelete}
                  onToggleChecklist={onToggleChecklist}
                />
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
