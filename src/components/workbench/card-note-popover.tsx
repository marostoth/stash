import { Eye, Pencil, StickyNote, Trash2, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { MiniMarkdownToolbar } from '@/components/ui/mini-markdown-toolbar';
import { playTagPop, playUncheck } from '@/lib/audio/foley';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { handleMarkdownTextareaKeyDown } from '@/lib/utils/markdown-editor';
import {
  extractNotePreviewText,
  toggleMarkdownCheckboxLine,
} from '@/lib/utils/mini-markdown';

interface CardNotePopoverProps {
  link: LinkItem;
  cardHovered: boolean;
  soundEffects: boolean;
  motionMode: MotionMode;
  onPopoverOpenChange?: (open: boolean) => void;
}

const HOVER_REVEAL_DELAY_MS = 270;
const POPOVER_WIDTH_PX = 320;
const POPOVER_ESTIMATED_HEIGHT_PX = 256;
const VIEWPORT_MARGIN_PX = 12;

interface PopoverCoords {
  top: number;
  left: number;
}

/**
 * Quiet inline card-note trigger & portal popover anchored to a LinkCard.
 * Reads and saves the dedicated `link.cardNote` Markdown field (independent of
 * the short `link.note` "Why I saved this" subtitle on the card face):
 * - Links with a `cardNote` display a subtle rest indicator and open directly in
 *   rendered Markdown preview with live interactive checklists + an `Edit` button.
 * - Links without a `cardNote` stay clean at rest, fade in after ~270ms hover,
 *   and open directly into an auto-focusing Markdown editor.
 */
export function CardNotePopover({
  link,
  cardHovered,
  soundEffects,
  motionMode,
  onPopoverOpenChange,
}: CardNotePopoverProps) {
  const cardNoteText = link.cardNote ?? '';
  const hasCardNote = cardNoteText.trim().length > 0;
  const [hoverRevealed, setHoverRevealed] = useState(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [draft, setDraft] = useState(cardNoteText);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Delay-reveal empty note icon only after hovering the card for ~270ms
  useEffect(() => {
    if (hasCardNote || open) {
      setHoverRevealed(true);
      return;
    }
    if (!cardHovered) {
      setHoverRevealed(false);
      return;
    }
    const timer = setTimeout(() => {
      setHoverRevealed(true);
    }, HOVER_REVEAL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [cardHovered, hasCardNote, open]);

  // Keep draft synced when popover is closed
  useEffect(() => {
    if (!open) {
      setDraft(cardNoteText);
    }
  }, [cardNoteText, open]);

  const computeCoords = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const rawLeft = rect.right - POPOVER_WIDTH_PX;
    const left = Math.round(
      Math.max(
        VIEWPORT_MARGIN_PX,
        Math.min(rawLeft, vw - POPOVER_WIDTH_PX - VIEWPORT_MARGIN_PX),
      ),
    );
    const openAbove =
      vh - rect.bottom < POPOVER_ESTIMATED_HEIGHT_PX + VIEWPORT_MARGIN_PX &&
      rect.top > POPOVER_ESTIMATED_HEIGHT_PX;
    const top = Math.round(
      openAbove
        ? Math.max(
            VIEWPORT_MARGIN_PX,
            rect.top - POPOVER_ESTIMATED_HEIGHT_PX - 6,
          )
        : Math.min(rect.bottom + 6, vh - POPOVER_ESTIMATED_HEIGHT_PX),
    );

    setCoords({ top, left });
  }, []);

  const persistAndClose = useCallback(
    async (valueToSave: string) => {
      setOpen(false);
      onPopoverOpenChange?.(false);
      const trimmed = valueToSave.trim();
      if (trimmed !== cardNoteText.trim()) {
        await stashRepo.updateLink(link.id, { cardNote: trimmed });
      }
    },
    [cardNoteText, link.id, onPopoverOpenChange],
  );

  // Auto-grow textarea cleanly
  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(240, Math.max(96, el.scrollHeight))}px`;
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    computeCoords();
    if (tab === 'edit') {
      requestAnimationFrame(() => {
        resizeTextarea();
        const el = textareaRef.current;
        if (el) {
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }
      });
    }
  }, [computeCoords, open, resizeTextarea, tab]);

  // Click-away auto-save, capture-phase Escape, and viewport reposition
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      void persistAndClose(draftRef.current);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        void persistAndClose(draftRef.current);
      }
    };

    const onViewportChange = () => computeCoords();

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [computeCoords, open, persistAndClose]);

  const handleToggleOpen = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (open) {
      void persistAndClose(draftRef.current);
      return;
    }
    setDraft(cardNoteText);
    setTab(hasCardNote ? 'preview' : 'edit');
    setOpen(true);
    onPopoverOpenChange?.(true);
  };

  const handleToggleChecklist = (lineIndex: number, nextChecked: boolean) => {
    const updated = toggleMarkdownCheckboxLine(draftRef.current, lineIndex);
    setDraft(updated);
    if (nextChecked) {
      playTagPop(soundEffects, motionMode);
    } else {
      playUncheck(soundEffects);
    }
    void stashRepo.updateLink(link.id, { cardNote: updated });
  };

  const handleClear = async () => {
    setDraft('');
    setOpen(false);
    onPopoverOpenChange?.(false);
    if (hasCardNote) {
      await stashRepo.updateLink(link.id, { cardNote: '' });
    }
  };

  const previewSnippet = hasCardNote
    ? extractNotePreviewText(cardNoteText).slice(0, 90)
    : '';
  const visible = hasCardNote || hoverRevealed || open;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-dnd-no-drag="true"
        aria-label={
          hasCardNote
            ? `View or edit card note for ${link.title}`
            : `Add card note to ${link.title}`
        }
        aria-expanded={open}
        title={hasCardNote ? `Card note: ${previewSnippet}` : 'Add card note'}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={handleToggleOpen}
        className={cn(
          'absolute right-2 bottom-2 z-[14] inline-flex h-6 w-6 items-center justify-center rounded-control border transition-[opacity,background-color,border-color,color] duration-150 cursor-pointer focus-visible:opacity-100 focus-visible:pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
          open
            ? 'pointer-events-auto opacity-100 border-accent/60 bg-accent/15 text-accent'
            : hasCardNote
              ? 'pointer-events-auto opacity-75 border-hairline bg-panel/85 text-fg-muted hover:opacity-100 hover:border-accent/45 hover:text-accent'
              : visible
                ? 'pointer-events-auto opacity-65 border-transparent bg-panel/75 text-fg-muted hover:opacity-100 hover:border-hairline hover:text-fg'
                : 'pointer-events-none opacity-0 border-transparent text-fg-muted',
        )}
      >
        <StickyNote className="h-3 w-3" />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            data-stash-popover-open="true"
            role="dialog"
            aria-label={`Card note for ${link.title}`}
            style={{
              top: coords.top,
              left: coords.left,
              width: POPOVER_WIDTH_PX,
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="fixed z-50 rounded-card border border-border bg-[var(--stash-panel)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 rounded-t-card border-b border-hairline bg-canvas/55 px-3 py-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <StickyNote className="h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="truncate font-mono text-[10px] font-medium uppercase tracking-wider text-fg-muted">
                  Card Note
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {draft.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setTab((prev) => (prev === 'edit' ? 'preview' : 'edit'))
                    }
                    title={tab === 'edit' ? 'Preview Markdown' : 'Edit note'}
                    className="inline-flex h-6 items-center gap-1 rounded-control border border-hairline bg-card/80 px-1.5 font-mono text-[10px] text-fg-muted transition-colors hover:border-border hover:text-fg cursor-pointer"
                  >
                    {tab === 'edit' ? (
                      <>
                        <Eye className="h-2.5 w-2.5" />
                        <span>Preview</span>
                      </>
                    ) : (
                      <>
                        <Pencil className="h-2.5 w-2.5" />
                        <span>Edit</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close note popover"
                  onClick={() => void persistAndClose(draftRef.current)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-card-hover hover:text-fg cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-3">
              {tab === 'preview' && draft.trim().length > 0 ? (
                <div className="max-h-[240px] overflow-y-auto pr-0.5">
                  <MiniMarkdown
                    content={draft}
                    onToggleCheckbox={handleToggleChecklist}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <MiniMarkdownToolbar
                    textareaRef={textareaRef}
                    value={draft}
                    onChange={(next) => {
                      setDraft(next);
                      resizeTextarea();
                    }}
                    onAfterFormat={resizeTextarea}
                  />
                  <textarea
                    ref={textareaRef}
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      resizeTextarea();
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        void persistAndClose(draftRef.current);
                        return;
                      }
                      handleMarkdownTextareaKeyDown(
                        e,
                        draftRef.current,
                        setDraft,
                        resizeTextarea,
                      );
                    }}
                    placeholder="Write detailed notes, snippets, or - [ ] checklists..."
                    aria-label="Card note Markdown text"
                    className="min-h-[96px] w-full resize-none rounded-control border border-hairline bg-canvas/75 px-2.5 py-2 text-xs leading-relaxed text-fg placeholder:text-fg-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                  />
                  <p className="font-mono text-[9.5px] text-fg-muted/80">
                    Markdown &amp; - [ ] checklists supported
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 rounded-b-card border-t border-hairline bg-canvas/45 px-3 py-1.5">
              <div className="flex items-center gap-1.5">
                {hasCardNote && (
                  <button
                    type="button"
                    onClick={() => void handleClear()}
                    className="inline-flex h-6 items-center gap-1 rounded-control px-1.5 text-[11px] text-fg-muted transition-colors hover:bg-danger/15 hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                )}
                {tab === 'edit' && (
                  <span className="font-mono text-[9px] text-fg-muted/80">
                    Cmd/Ctrl+Enter
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => void persistAndClose(draftRef.current)}
                className="inline-flex h-6 items-center rounded-control border border-accent/50 bg-accent/14 px-2.5 text-[11px] font-medium text-accent transition-colors hover:bg-accent/22 cursor-pointer"
              >
                {tab === 'edit' ? 'Save' : 'Done'}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
