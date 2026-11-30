import { Check, Copy, Pencil, Star, StickyNote, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import type * as React from 'react';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import type { LinkItem } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { HighlightText } from '@/lib/utils/highlight-match';

interface NoteCardOverlayReaderProps {
  link: LinkItem;
  displayTitle: string;
  searchQuery: string;
  isMicro: boolean;
  isStarred: boolean;
  hasBody: boolean;
  isOff: boolean;
  copied: boolean;
  needsScroll: boolean;
  bodyScrollMaxHeight: number;
  onCopy: (event: React.MouseEvent) => void;
  onStartInlineEdit: () => void;
  onToggleStar: (event: React.MouseEvent) => void;
  onDelete: (event: React.MouseEvent) => void;
  onToggleChecklist: (lineIndex: number, nextChecked: boolean) => void;
}

/**
 * Read-mode content for `NoteCardOverlay`: stationary header + action strip,
 * interactive Markdown body with live checkboxes, and tag footer.
 */
export function NoteCardOverlayReader({
  link,
  displayTitle,
  searchQuery,
  isMicro,
  isStarred,
  hasBody,
  isOff,
  copied,
  needsScroll,
  bodyScrollMaxHeight,
  onCopy,
  onStartInlineEdit,
  onToggleStar,
  onDelete,
  onToggleChecklist,
}: NoteCardOverlayReaderProps) {
  return (
    <>
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <StickyNote
            className="h-3.5 w-3.5 shrink-0 text-fg-muted"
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
          exit={{ opacity: 0, transition: { duration: isOff ? 0 : 0.08 } }}
          transition={{ duration: isOff ? 0 : 0.14 }}
          className="-my-1 flex shrink-0 cursor-default items-center gap-0.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label={`Copy ${displayTitle}`}
            title={copied ? 'Copied!' : 'Copy note text'}
            onClick={onCopy}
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
            title="Edit note inline"
            onClick={(e) => {
              e.stopPropagation();
              onStartInlineEdit();
            }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-card-hover hover:text-fg cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            aria-label={
              isStarred ? `Unstar ${displayTitle}` : `Star ${displayTitle}`
            }
            title={isStarred ? 'Remove star' : 'Star note'}
            onClick={onToggleStar}
            className={cn(
              'inline-flex h-6 w-6 items-center justify-center rounded-control transition-colors hover:bg-card-hover cursor-pointer',
              isStarred ? 'text-accent' : 'text-fg-muted hover:text-accent',
            )}
          >
            <Star
              className={cn('h-3 w-3', isStarred && 'fill-accent text-accent')}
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

      <div
        className={cn('mt-1.5', needsScroll && 'overflow-y-auto pr-1')}
        style={needsScroll ? { maxHeight: bodyScrollMaxHeight } : undefined}
      >
        {hasBody ? (
          <MiniMarkdown
            content={link.note}
            compact
            onToggleCheckbox={onToggleChecklist}
          />
        ) : (
          <button
            type="button"
            data-dnd-no-drag="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onStartInlineEdit();
            }}
            className="text-left text-xs italic text-fg-muted transition-colors hover:text-fg cursor-pointer"
          >
            Empty note — click to write Markdown or checklists.
          </button>
        )}
      </div>

      {link.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 border-t border-hairline/75 pt-2">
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
    </>
  );
}
