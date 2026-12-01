import { Crosshair, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { LinkFavicon } from '@/components/LinkFavicon';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { Tip } from '@/components/ui/tooltip';
import { AttachedNoteOverlay } from '@/components/workbench/attached-note-overlay';
import { clearAttachedCardNoteWithUndo } from '@/components/workbench/card-note-undo-toast';
import type { NoteAnchorRect } from '@/components/workbench/note-card-overlay';
import { playTagPop, playUncheck } from '@/lib/audio/foley';
import { markOverlayClosed, shouldSkipHoverDelay } from '@/lib/motion/presets';
import { stashRepo } from '@/lib/storage/repo';
import type { CardDensity, LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { isStashPopoverOpen } from '@/lib/utils/popover-guard';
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
      // Never hover-open a second note while an editor/pinned note is open.
      if (isStashPopoverOpen()) return;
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
    if (nextChecked) playTagPop(soundEffects, motionMode);
    else playUncheck(soundEffects);
    void stashRepo.setChecklistLine(
      link.id,
      'cardNote',
      lineIndex,
      nextChecked,
    );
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
      className="stash-card-lift group/attached relative flex h-full min-w-0 flex-col overflow-hidden rounded-card border border-hairline bg-card"
    >
      {/* Slim parent-link header strip */}
      <div className="relative flex items-center gap-1.5 border-b border-hairline/80 bg-panel/65 px-2.5 py-1.5">
        <Tip label={`${link.title} — ${domain}`}>
          <a
            href={toSafeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void stashRepo.markLinkOpened(link.id)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-accent"
          >
            <LinkFavicon
              url={link.url}
              faviconUrl={link.faviconUrl}
              size="sm"
            />
            <span className="min-w-0 truncate text-meta font-medium text-fg">
              {link.title}
            </span>
          </a>
        </Tip>

        {/* Actions float over the title end on hover / keyboard focus, so the
            resting title can use the full header width. */}
        <div className="pointer-events-none absolute inset-y-0 right-0 bg-card opacity-0 transition-opacity duration-150 group-hover/attached:pointer-events-auto group-hover/attached:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100">
          <div className="flex h-full items-center gap-0.5 bg-panel/65 pr-2 pl-1.5">
            <Tip label={`Open ${domain}`}>
              <a
                href={toSafeHref(link.url)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void stashRepo.markLinkOpened(link.id)}
                aria-label={`Open ${link.title}`}
                className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-card-hover hover:text-fg"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            </Tip>
            <Tip label="Locate card in its Space">
              <button
                type="button"
                onClick={() => onLocate(link)}
                aria-label={`Locate ${link.title} in its Space`}
                className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-card-hover hover:text-accent cursor-pointer"
              >
                <Crosshair className="h-3 w-3" />
              </button>
            </Tip>
            <Tip label="Edit note">
              <button
                type="button"
                onClick={openForEdit}
                aria-label={`Edit note on ${link.title}`}
                className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-card-hover hover:text-fg cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </Tip>
            <Tip label="Clear note (keeps link)">
              <button
                type="button"
                onClick={() =>
                  clearAttachedCardNoteWithUndo(link, soundEffects)
                }
                aria-label={`Clear note on ${link.title}`}
                className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </Tip>
          </div>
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
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[var(--stash-card)] to-transparent"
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
        soundEffects={soundEffects}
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
