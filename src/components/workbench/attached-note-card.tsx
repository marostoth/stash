import { Crosshair, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { LinkFavicon } from '@/components/LinkFavicon';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { AttachedNoteOverlay } from '@/components/workbench/attached-note-overlay';
import type { NoteAnchorRect } from '@/components/workbench/note-card-overlay';
import { playDelete, playTagPop, playUncheck } from '@/lib/audio/foley';
import { markOverlayClosed, shouldSkipHoverDelay } from '@/lib/motion/presets';
import { stashRepo } from '@/lib/storage/repo';
import type { CardDensity, LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { toggleMarkdownCheckboxLine } from '@/lib/utils/mini-markdown';
import { extractDomain, toSafeHref } from '@/lib/utils/url';

const HOVER_EXPAND_DELAY_MS = 130;
const CLOSE_GRACE_MS = 70;

interface AttachedNoteCardProps {
  link: LinkItem;
  density: CardDensity;
  motionMode: MotionMode;
  soundEffects: boolean;
  onLocate: (link: LinkItem) => void;
}

export function clearAttachedCardNoteWithUndo(
  link: LinkItem,
  soundEffects: boolean,
): void {
  const previousNote = link.cardNote ?? '';
  if (!previousNote.trim()) return;
  playDelete(soundEffects);
  void stashRepo.updateLink(link.id, { cardNote: '' });

  let undone = false;
  toast(`Cleared note on "${link.title}"`, {
    duration: 5000,
    className: 'stash-undo-toast',
    action: {
      label: 'Undo',
      onClick: () => {
        if (undone) return;
        undone = true;
        void stashRepo.updateLink(link.id, { cardNote: previousNote });
      },
    },
  });
}

/**
 * Grid card for an attached `link.cardNote` inside the virtual `Notes` Space.
 * Pairs a slim parent-link header strip (favicon, title, Open, Locate, Edit,
 * Clear Note) with rendered Markdown + live checklists and smooth downward
 * hover/edit expansion via `AttachedNoteOverlay`.
 */
export const AttachedNoteCard = memo(function AttachedNoteCard({
  link,
  density,
  motionMode,
  soundEffects,
  onLocate,
}: AttachedNoteCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const bodyClipRef = useRef<HTMLDivElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [inlineEditing, setInlineEditing] = useState(false);
  const [skipEnterAnim, setSkipEnterAnim] = useState(false);
  const [anchorRect, setAnchorRect] = useState<NoteAnchorRect | null>(null);

  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerInCardRef = useRef(false);
  const pointerInOverlayRef = useRef(false);
  const expandedRef = useRef(false);
  expandedRef.current = expanded;
  const editingRef = useRef(false);
  editingRef.current = inlineEditing;

  const clearTimers = useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const captureAnchor = useCallback((): NoteAnchorRect | null => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    return {
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  }, []);

  const closeOverlay = useCallback(
    (recordCooldown = true) => {
      clearTimers();
      pointerInCardRef.current = false;
      pointerInOverlayRef.current = false;
      setInlineEditing(false);
      if (expandedRef.current) {
        if (recordCooldown) markOverlayClosed();
        setExpanded(false);
      }
    },
    [clearTimers],
  );

  const scheduleClose = useCallback(() => {
    if (editingRef.current) return;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      if (
        !editingRef.current &&
        !pointerInCardRef.current &&
        !pointerInOverlayRef.current &&
        expandedRef.current
      ) {
        markOverlayClosed();
        setExpanded(false);
      }
    }, CLOSE_GRACE_MS);
  }, []);

  const openForEdit = useCallback(() => {
    clearTimers();
    const rect = captureAnchor();
    if (rect) setAnchorRect(rect);
    setSkipEnterAnim(false);
    setInlineEditing(true);
    setExpanded(true);
  }, [captureAnchor, clearTimers]);

  const handleCardPointerEnter = () => {
    pointerInCardRef.current = true;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (expandedRef.current) return;

    const clipEl = bodyClipRef.current;
    const isOverflowing =
      clipEl !== null && clipEl.scrollHeight > clipEl.clientHeight + 2;
    if (!isOverflowing) return;

    const openExpanded = (instant: boolean) => {
      if (!pointerInCardRef.current) return;
      const rect = captureAnchor();
      if (!rect) return;
      setAnchorRect(rect);
      setSkipEnterAnim(instant);
      setExpanded(true);
    };

    if (shouldSkipHoverDelay()) {
      openExpanded(true);
      return;
    }
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = null;
      openExpanded(false);
    }, HOVER_EXPAND_DELAY_MS);
  };

  const handleCardPointerLeave = () => {
    pointerInCardRef.current = false;
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (expandedRef.current) scheduleClose();
  };

  const handleToggleChecklist = (lineIndex: number, nextChecked: boolean) => {
    const updated = toggleMarkdownCheckboxLine(link.cardNote ?? '', lineIndex);
    if (nextChecked) playTagPop(soundEffects, motionMode);
    else playUncheck(soundEffects);
    void stashRepo.updateLink(link.id, { cardNote: updated });
  };

  const handleSaveInlineEdit = async (nextNote: string) => {
    const trimmed = nextNote.trim();
    setInlineEditing(false);
    if (!trimmed) {
      closeOverlay(false);
      clearAttachedCardNoteWithUndo(link, soundEffects);
      return;
    }
    if (trimmed !== (link.cardNote ?? '').trim()) {
      await stashRepo.updateLink(link.id, { cardNote: trimmed });
    }
    if (!pointerInCardRef.current && !pointerInOverlayRef.current) {
      scheduleClose();
    }
  };

  const domain = extractDomain(link.url);
  const isMicro = density === 'micro';
  const isCompact = density === 'compact';

  return (
    <div
      ref={cardRef}
      onPointerEnter={handleCardPointerEnter}
      onPointerLeave={handleCardPointerLeave}
      className="stash-card-lift group relative flex h-full min-w-0 flex-col overflow-hidden rounded-card border border-hairline bg-card"
    >
      {/* Slim parent-link header strip */}
      <div className="flex items-center justify-between gap-1.5 border-b border-hairline/80 bg-panel/65 px-2.5 py-1.5">
        <a
          href={toSafeHref(link.url)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void stashRepo.markLinkOpened(link.id)}
          title={`${link.title} — ${domain}`}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-accent"
        >
          <LinkFavicon url={link.url} faviconUrl={link.faviconUrl} size="sm" />
          <span className="min-w-0 truncate text-[11.5px] font-medium text-fg">
            {link.title}
          </span>
        </a>

        <div className="flex shrink-0 items-center gap-0.5">
          <a
            href={toSafeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void stashRepo.markLinkOpened(link.id)}
            aria-label={`Open ${link.title}`}
            title={`Open ${domain}`}
            className="stash-pressable inline-flex h-5 w-5 items-center justify-center rounded text-fg-muted hover:bg-card-hover hover:text-fg"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={() => onLocate(link)}
            aria-label={`Locate ${link.title} in its Space`}
            title="Locate card in its Space"
            className="stash-pressable inline-flex h-5 w-5 items-center justify-center rounded text-fg-muted hover:bg-card-hover hover:text-accent cursor-pointer"
          >
            <Crosshair className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={openForEdit}
            aria-label={`Edit note on ${link.title}`}
            title="Edit note"
            className="stash-pressable inline-flex h-5 w-5 items-center justify-center rounded text-fg-muted hover:bg-card-hover hover:text-fg cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => clearAttachedCardNoteWithUndo(link, soundEffects)}
            aria-label={`Clear note on ${link.title}`}
            title="Clear note (keeps link)"
            className="stash-pressable inline-flex h-5 w-5 items-center justify-center rounded text-fg-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Rendered Markdown cardNote body */}
      <div
        ref={bodyClipRef}
        className={cn(
          'relative flex-1 overflow-hidden',
          isMicro
            ? 'max-h-[4.2rem] px-2.5 py-2'
            : isCompact
              ? 'max-h-[5.5rem] px-3 py-2'
              : 'max-h-[7rem] px-3 py-2.5',
        )}
      >
        <MiniMarkdown
          content={link.cardNote ?? ''}
          onToggleCheckbox={handleToggleChecklist}
        />
      </div>

      <AttachedNoteOverlay
        open={expanded}
        skipEnterAnim={skipEnterAnim}
        editing={inlineEditing}
        anchorRect={anchorRect}
        density={density}
        link={link}
        motionMode={motionMode}
        onOverlayPointerEnter={() => {
          pointerInOverlayRef.current = true;
          if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
          }
        }}
        onOverlayPointerLeave={() => {
          pointerInOverlayRef.current = false;
          scheduleClose();
        }}
        onDismissImmediate={() => closeOverlay(true)}
        onDismissWithSettle={() => closeOverlay(true)}
        onExitComplete={() => setAnchorRect(null)}
        onStartInlineEdit={() => setInlineEditing(true)}
        onSaveInlineEdit={(next) => void handleSaveInlineEdit(next)}
        onCancelInlineEdit={() => {
          setInlineEditing(false);
          if (!pointerInCardRef.current && !pointerInOverlayRef.current) {
            scheduleClose();
          }
        }}
        onLocate={() => {
          closeOverlay(false);
          onLocate(link);
        }}
        onOpenLink={() => void stashRepo.markLinkOpened(link.id)}
        onClearNote={() => {
          closeOverlay(false);
          clearAttachedCardNoteWithUndo(link, soundEffects);
        }}
        onToggleChecklist={handleToggleChecklist}
      />
    </div>
  );
});
