import { Eye, Pencil, StickyNote, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createPortal } from 'react-dom';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { MiniMarkdownToolbar } from '@/components/ui/mini-markdown-toolbar';
import { Tip } from '@/components/ui/tooltip';
import { CopyNoteButton } from '@/components/workbench/copy-note-button';
import { NoteBackdropScrim } from '@/components/workbench/note-backdrop-scrim';
import {
  CARD_NOTE_POPOVER_WIDTH_PX,
  useCardNotePopover,
} from '@/hooks/use-card-note-popover';
import { useCopyNoteText } from '@/hooks/use-copy-note-text';
import { resolveTextPopoverMotion } from '@/lib/motion/presets';
import type { LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { handleMarkdownTextareaKeyDown } from '@/lib/utils/markdown-editor';

interface CardNotePopoverProps {
  link: LinkItem;
  cardHovered: boolean;
  soundEffects: boolean;
  motionMode: MotionMode;
  onPopoverOpenChange?: (open: boolean) => void;
  /** Goes up by one each time N is pressed on the card (spec 002). */
  keyboardOpenSignal?: number;
}

/**
 * Inline card-note trigger & portal popover anchored to a LinkCard.
 * Reads and saves the dedicated `link.cardNote` Markdown field (independent of
 * the short `link.note` "Why I saved this" subtitle on the card face):
 * - Links with a `cardNote` show an accent rest icon and open on hover directly
 *   in rendered Markdown preview (no click needed; clicking locks/edits).
 * - Links without a `cardNote` stay clean at rest, fade in after ~270ms hover,
 *   and open directly into an auto-focusing Markdown editor on click.
 */
export function CardNotePopover({
  link,
  cardHovered,
  soundEffects,
  motionMode,
  onPopoverOpenChange,
  keyboardOpenSignal,
}: CardNotePopoverProps) {
  const {
    hasCardNote,
    visible,
    open,
    pinnedOpen,
    skipEnterAnim,
    tab,
    draft,
    setDraft,
    draftRef,
    coords,
    triggerRef,
    popoverRef,
    textareaRef,
    resizeTextarea,
    persistAndClose,
    handleTriggerPointerEnter,
    handleTriggerPointerLeave,
    handlePopoverPointerEnter,
    handlePopoverPointerLeave,
    handleToggleOpen,
    handleToggleTab,
    handleToggleChecklist,
    handleClear,
  } = useCardNotePopover({
    link,
    cardHovered,
    soundEffects,
    motionMode,
    onPopoverOpenChange,
    keyboardOpenSignal,
  });

  const { copied, copyText } = useCopyNoteText(soundEffects, motionMode);
  const isAbove = coords?.placement === 'above';
  const popoverMotion = resolveTextPopoverMotion(
    motionMode,
    isAbove ? 3 : -3,
    skipEnterAnim,
  );

  return (
    <>
      <Tip label={hasCardNote ? undefined : 'Add card note'}>
        <button
          ref={triggerRef}
          type="button"
          // Keyboard users press N on the card instead (spec 002).
          tabIndex={-1}
          data-dnd-no-drag="true"
          aria-label={
            hasCardNote
              ? `View or edit card note for ${link.title}`
              : `Add card note to ${link.title}`
          }
          aria-expanded={open}
          onPointerEnter={handleTriggerPointerEnter}
          onPointerLeave={handleTriggerPointerLeave}
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleToggleOpen}
          className={cn(
            'absolute right-2 bottom-2 z-[14] inline-flex h-6 w-6 items-center justify-center rounded-control border transition-[opacity,background-color,border-color,color] duration-150 cursor-pointer focus-visible:opacity-100 focus-visible:pointer-events-auto',
            open
              ? 'pointer-events-auto opacity-100 border-accent/70 bg-accent/20 text-accent'
              : hasCardNote
                ? 'pointer-events-auto opacity-95 border-accent/45 bg-accent/12 text-accent hover:opacity-100 hover:border-accent/70 hover:bg-accent/20'
                : visible
                  ? 'pointer-events-auto opacity-65 border-transparent bg-panel/75 text-fg-muted hover:opacity-100 hover:border-hairline hover:text-fg'
                  : 'pointer-events-none opacity-0 border-transparent text-fg-muted',
          )}
        >
          <StickyNote className="h-3 w-3" />
        </button>
      </Tip>

      <NoteBackdropScrim
        open={Boolean(open && coords)}
        motionMode={motionMode}
        skipEnterAnim={skipEnterAnim}
      />

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.div
                key="card-note-popover"
                ref={popoverRef}
                // Only a pinned / editing popover blocks hover-opens and
                // shortcuts; a hover preview must let the user glide on.
                data-stash-popover-open={
                  pinnedOpen || tab === 'edit' ? 'true' : undefined
                }
                role="dialog"
                aria-label={`Card note for ${link.title}`}
                initial={popoverMotion.initial}
                animate={popoverMotion.animate}
                exit={popoverMotion.exit}
                transition={popoverMotion.transition}
                style={{
                  top: coords.top,
                  left: coords.left,
                  width: CARD_NOTE_POPOVER_WIDTH_PX,
                }}
                onPointerEnter={handlePopoverPointerEnter}
                onPointerLeave={handlePopoverPointerLeave}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className="stash-surface-bevel fixed z-50 rounded-card border border-border bg-[var(--stash-panel)]"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 rounded-t-card border-b border-hairline bg-canvas/55 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <StickyNote className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="eyebrow truncate font-medium text-fg-muted">
                      Card Note
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {draft.trim().length > 0 && (
                      <CopyNoteButton
                        copied={copied}
                        label={`Copy card note for ${link.title}`}
                        onCopy={() => void copyText(draft)}
                      />
                    )}
                    {draft.trim().length > 0 && (
                      <Tip
                        label={
                          tab === 'edit' ? 'Preview Markdown' : 'Edit note'
                        }
                      >
                        <button
                          type="button"
                          onClick={handleToggleTab}
                          className="inline-flex h-6 items-center gap-1 rounded-control border border-hairline bg-card/80 px-1.5 tabular-nums text-meta text-fg-muted transition-colors hover:border-border hover:text-fg cursor-pointer"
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
                      </Tip>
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
                        className="min-h-[96px] w-full resize-none rounded-control border border-hairline bg-canvas/75 px-2.5 py-2 text-ui leading-relaxed text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                      />
                      <p className="tabular-nums text-meta text-fg-muted">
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
                        className="inline-flex h-6 items-center gap-1 rounded-control px-1.5 text-meta text-fg-muted transition-colors hover:bg-danger/15 hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Clear</span>
                      </button>
                    )}
                    {tab === 'edit' && (
                      <span className="tabular-nums text-meta text-fg-muted">
                        Cmd/Ctrl+Enter
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void persistAndClose(draftRef.current)}
                    className="inline-flex h-6 items-center rounded-control border border-accent/50 bg-accent/14 px-2.5 text-meta font-medium text-accent transition-colors hover:bg-accent/22 cursor-pointer"
                  >
                    {tab === 'edit' ? 'Save' : 'Done'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
