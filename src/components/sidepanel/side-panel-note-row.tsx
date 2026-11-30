import {
  ChevronDown,
  ChevronRight,
  Pencil,
  Star,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { Tip } from '@/components/ui/tooltip';
import { SmoothCollapse } from '@/components/workbench/smooth-collapse';
import { playTagPop, playUncheck } from '@/lib/audio/foley';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { HighlightText } from '@/lib/utils/highlight-match';
import { extractNotePreviewText } from '@/lib/utils/mini-markdown';

interface SidePanelNoteRowProps {
  link: LinkItem;
  searchQuery: string;
  soundEffects: boolean;
  motionMode: MotionMode;
  onToggleStar: (event: React.MouseEvent, link: LinkItem) => void;
  onDelete: (event: React.MouseEvent, link: LinkItem) => void;
}

/**
 * Standalone Markdown note mini-card for the Chrome Side Panel (320px-safe).
 * Uses a StickyNote glyph instead of a favicon and expands inline on click
 * (no hover overlay at narrow Side Panel widths) with live checklist and edit support.
 */
export function SidePanelNoteRow({
  link,
  searchQuery,
  soundEffects,
  motionMode,
  onToggleStar,
  onDelete,
}: SidePanelNoteRowProps) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(link.title);
  const [draftBody, setDraftBody] = useState(link.note);

  const isStarred = link.starred === true;
  const displayTitle = link.title.trim() || 'Note';
  const previewText = extractNotePreviewText(link.note);

  const handleToggleChecklist = (lineIndex: number, nextChecked: boolean) => {
    if (nextChecked) playTagPop(soundEffects, motionMode);
    else playUncheck(soundEffects);
    void stashRepo.setChecklistLine(link.id, 'note', lineIndex, nextChecked);
  };

  const handleStartEdit = (event: React.MouseEvent) => {
    event.stopPropagation();
    setDraftTitle(link.title);
    setDraftBody(link.note);
    setExpanded(true);
    setEditing(true);
  };

  const handleSaveEdit = async () => {
    setEditing(false);
    const nextTitle = draftTitle.trim();
    const nextNote = draftBody.trim();
    if (nextTitle !== link.title || nextNote !== link.note) {
      await stashRepo.updateLink(link.id, { title: nextTitle, note: nextNote });
    }
  };

  return (
    <div
      className={cn(
        'relative w-full min-w-0 overflow-hidden rounded-control border border-hairline bg-[color-mix(in_srgb,var(--stash-card)_93%,var(--stash-accent)_4%)] transition-colors hover:border-border',
        isStarred && 'border-accent/35',
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1.5 left-0 w-[2.5px] rounded-r-full bg-accent/65"
      />

      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          if (editing) return;
          setExpanded((prev) => !prev);
        }}
        className="flex w-full min-w-0 items-start gap-2 overflow-hidden px-2.5 py-2 pl-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/45"
      >
        <StickyNote
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-1">
            <span className="min-w-0 flex-1 truncate text-xs font-semibold leading-tight text-fg">
              <HighlightText text={displayTitle} query={searchQuery} />
            </span>
            {expanded ? (
              <ChevronDown className="h-3 w-3 shrink-0 text-fg-muted" />
            ) : (
              <ChevronRight className="h-3 w-3 shrink-0 text-fg-muted" />
            )}
          </div>
          {!expanded && previewText && (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-fg-muted">
              <HighlightText text={previewText} query={searchQuery} />
            </p>
          )}
        </div>
      </button>

      <SmoothCollapse open={expanded} motionMode={motionMode}>
        <div className="min-w-0 space-y-2 border-t border-hairline/75 bg-canvas/45 px-3 py-2">
          {editing ? (
            <div className="space-y-1.5">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Note title (optional)"
                aria-label="Note title"
                className="h-7 w-full rounded-control border border-hairline bg-[var(--stash-panel)] px-2 text-xs font-medium text-fg focus:border-accent focus:outline-none"
              />
              <textarea
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    void handleSaveEdit();
                  } else if (e.key === 'Escape') {
                    e.stopPropagation();
                    setEditing(false);
                  }
                }}
                rows={4}
                placeholder="Markdown note..."
                aria-label="Note body"
                className="w-full resize-none rounded-control border border-hairline bg-[var(--stash-panel)] px-2 py-1.5 font-mono text-[11px] text-fg focus:border-accent focus:outline-none"
              />
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="inline-flex h-6 items-center rounded px-2 text-[11px] text-fg-muted hover:bg-card-hover hover:text-fg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveEdit()}
                  className="inline-flex h-6 items-center rounded border border-accent/50 bg-accent/15 px-2 text-[11px] font-medium text-accent hover:bg-accent/25 cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <>
              {link.note.trim() ? (
                <MiniMarkdown
                  content={link.note}
                  compact
                  onToggleCheckbox={handleToggleChecklist}
                />
              ) : (
                <p className="text-[11px] italic text-fg-muted">Empty note.</p>
              )}

              <div className="flex items-center justify-end gap-1 border-t border-hairline/60 pt-1.5">
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[10px] text-fg-muted transition-colors hover:bg-card-hover hover:text-fg cursor-pointer"
                >
                  <Pencil className="h-2.5 w-2.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => onToggleStar(e, link)}
                  aria-label={isStarred ? 'Remove star' : 'Star note'}
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-card-hover cursor-pointer',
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
                <Tip label="Delete (Undo available)">
                  <button
                    type="button"
                    onClick={(e) => onDelete(e, link)}
                    aria-label={`Delete ${displayTitle}`}
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-fg-muted transition-colors hover:bg-danger/15 hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </Tip>
              </div>
            </>
          )}
        </div>
      </SmoothCollapse>
    </div>
  );
}
