import {
  Check,
  Crosshair,
  ExternalLink,
  Pencil,
  Star,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { LinkFavicon } from '@/components/LinkFavicon';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { MiniMarkdownToolbar } from '@/components/ui/mini-markdown-toolbar';
import { Tip } from '@/components/ui/tooltip';
import { showDeletedLinkToast } from '@/components/workbench/card-effects';
import { clearAttachedCardNoteWithUndo } from '@/components/workbench/card-note-undo-toast';
import {
  playDelete,
  playHoverRiffle,
  playTagPop,
  playUncheck,
} from '@/lib/audio/foley';
import type { NotesSpaceEntry } from '@/lib/notes/notes-space';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { HighlightText } from '@/lib/utils/highlight-match';
import { handleMarkdownTextareaKeyDown } from '@/lib/utils/markdown-editor';
import { extractDomain, toSafeHref } from '@/lib/utils/url';
import { useUiStore } from '@/store/ui-store';

interface NotesSpaceDetailsRowProps {
  entry: NotesSpaceEntry;
  motionMode: MotionMode;
  soundEffects: boolean;
  onLocate: (link: LinkItem) => void;
}

/**
 * Stacked Details row for both standalone notes and attached link `cardNote`s
 * inside the virtual `Notes` Space. Supports live Markdown checklists, inline
 * editing via the shared `MiniMarkdownToolbar`, and pointer-only hover foley.
 */
export const NotesSpaceDetailsRow = memo(function NotesSpaceDetailsRow({
  entry,
  motionMode,
  soundEffects,
  onLocate,
}: NotesSpaceDetailsRowProps) {
  const { item } = entry;
  const isStandalone = entry.kind === 'standalone';
  const searchQuery = useUiStore((s) => s.searchQuery);

  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const noteContent = isStandalone ? item.note : (item.cardNote ?? '');
  const displayTitle = item.title.trim() || (isStandalone ? 'Note' : item.url);
  const domain = isStandalone ? '' : extractDomain(item.url);
  const isStarred = item.starred === true;

  const startEditing = () => {
    setDraftTitle(item.title);
    setDraftBody(noteContent);
    setEditing(true);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleSave = async () => {
    const trimmedBody = draftBody.trim();
    setEditing(false);
    if (isStandalone) {
      const trimmedTitle = draftTitle.trim();
      if (trimmedTitle !== item.title || trimmedBody !== item.note) {
        await stashRepo.updateLink(item.id, {
          title: trimmedTitle,
          note: trimmedBody,
        });
      }
      return;
    }
    if (!trimmedBody) {
      clearAttachedCardNoteWithUndo(item, soundEffects);
      return;
    }
    if (trimmedBody !== (item.cardNote ?? '').trim()) {
      await stashRepo.updateLink(item.id, { cardNote: trimmedBody });
    }
  };

  const handleToggleChecklist = (lineIndex: number, nextChecked: boolean) => {
    if (nextChecked) playTagPop(soundEffects, motionMode);
    else playUncheck(soundEffects);
    void stashRepo.setChecklistLine(
      item.id,
      isStandalone ? 'note' : 'cardNote',
      lineIndex,
      nextChecked,
    );
  };

  const handleToggleStar = async () => {
    const nextStarred = !isStarred;
    const res = await stashRepo.updateLink(item.id, { starred: nextStarred });
    if (res.ok && nextStarred) {
      playTagPop(soundEffects, motionMode);
    }
  };

  const handleDelete = async () => {
    if (!isStandalone) {
      clearAttachedCardNoteWithUndo(item, soundEffects);
      return;
    }
    const snapshot: LinkItem = { ...item, tags: [...item.tags] };
    const deleted = await stashRepo.deleteLink(snapshot.id);
    if (!deleted) return;
    playDelete(soundEffects);
    showDeletedLinkToast(snapshot, { soundEffects, motionMode });
  };

  return (
    <div
      data-vfx-occluder="true"
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') {
          playHoverRiffle(soundEffects, motionMode);
        }
      }}
      className={cn(
        'group/row relative border-t border-hairline first:border-t-0 transition-colors hover:bg-card-hover/65',
        isStandalone
          ? 'bg-[color-mix(in_srgb,var(--stash-card)_95%,var(--stash-accent)_4%)]'
          : 'bg-card/85',
      )}
    >
      {isStandalone && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-2 left-0 w-[2.5px] rounded-r-full bg-accent/65"
        />
      )}

      {/* Row Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {isStandalone ? (
            <>
              <StickyNote
                className="h-3.5 w-3.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span className="truncate text-ui font-semibold text-fg">
                <HighlightText text={displayTitle} query={searchQuery} />
              </span>
            </>
          ) : (
            <Tip label={`${displayTitle} — ${domain}`}>
              <a
                href={toSafeHref(item.url)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void stashRepo.markLinkOpened(item.id)}
                className="flex min-w-0 items-center gap-2 text-left hover:text-accent"
              >
                <LinkFavicon
                  url={item.url}
                  faviconUrl={item.faviconUrl}
                  size="sm"
                />
                <span className="truncate text-ui font-medium text-fg">
                  <HighlightText text={displayTitle} query={searchQuery} />
                </span>
                {domain && (
                  <span className="hidden shrink-0 tabular-nums text-meta text-fg-muted sm:inline">
                    {domain}
                  </span>
                )}
              </a>
            </Tip>
          )}

          {item.tags.length > 0 && (
            <div className="hidden shrink-0 items-center gap-1 lg:flex">
              {item.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-pill border border-hairline bg-panel px-1.5 py-0.25 tabular-nums text-micro text-fg-muted"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Row Actions */}
        <div className="flex shrink-0 items-center gap-0.5">
          {!isStandalone && (
            <>
              <Tip label={`Open ${domain}`}>
                <a
                  href={toSafeHref(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void stashRepo.markLinkOpened(item.id)}
                  aria-label={`Open ${displayTitle}`}
                  className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-panel hover:text-fg"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Tip>
              <Tip label="Locate card in its Space">
                <button
                  type="button"
                  onClick={() => onLocate(item)}
                  aria-label={`Locate ${displayTitle} in its Space`}
                  className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-panel hover:text-accent cursor-pointer"
                >
                  <Crosshair className="h-3 w-3" />
                </button>
              </Tip>
            </>
          )}
          {isStandalone && (
            <Tip label={isStarred ? 'Remove star' : 'Star note'}>
              <button
                type="button"
                onClick={() => void handleToggleStar()}
                aria-label={
                  isStarred ? `Unstar ${displayTitle}` : `Star ${displayTitle}`
                }
                className={cn(
                  'stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner hover:bg-panel cursor-pointer',
                  isStarred ? 'text-accent' : 'text-fg-muted hover:text-accent',
                )}
              >
                <Star
                  className={cn(
                    'h-3 w-3',
                    isStarred && 'fill-accent text-accent',
                  )}
                />
              </button>
            </Tip>
          )}
          <Tip label={editing ? 'Cancel edit' : 'Edit note'}>
            <button
              type="button"
              onClick={editing ? () => setEditing(false) : startEditing}
              aria-label={`Edit ${displayTitle}`}
              className={cn(
                'stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner hover:bg-panel cursor-pointer',
                editing ? 'text-accent' : 'text-fg-muted hover:text-fg',
              )}
            >
              <Pencil className="h-3 w-3" />
            </button>
          </Tip>
          <Tip
            label={
              isStandalone
                ? 'Delete note (Undo available)'
                : 'Clear note (keeps link)'
            }
          >
            <button
              type="button"
              onClick={() => void handleDelete()}
              aria-label={
                isStandalone
                  ? `Delete ${displayTitle}`
                  : `Clear note on ${displayTitle}`
              }
              className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-inner text-fg-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </Tip>
        </div>
      </div>

      {/* Note Body or Inline Editor */}
      <div className="border-t border-hairline/60 bg-canvas/35 px-3.5 py-2.5">
        {editing ? (
          // Marked as an open popover + keydown isolation so workbench-level
          // shortcuts (1–9 Space switching, arrows, `?`, Esc) never fire while typing.
          // biome-ignore lint/a11y/noStaticElementInteractions: keydown isolation wrapper only
          <div
            className="space-y-2"
            data-stash-popover-open="true"
            onKeyDown={(e) => e.stopPropagation()}
          >
            {isStandalone && (
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    void handleSave();
                    return;
                  }
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setEditing(false);
                  }
                }}
                placeholder="Note title..."
                className="w-full rounded-control border border-border bg-panel px-2.5 py-1 text-ui font-semibold text-fg outline-none focus:border-accent"
              />
            )}
            <MiniMarkdownToolbar
              textareaRef={textareaRef}
              value={draftBody}
              onChange={setDraftBody}
            />
            <textarea
              ref={textareaRef}
              value={draftBody}
              rows={4}
              onChange={(e) => setDraftBody(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleSave();
                  return;
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setEditing(false);
                  return;
                }
                handleMarkdownTextareaKeyDown(e, draftBody, setDraftBody);
              }}
              placeholder="Write a note (Markdown supported)..."
              className="w-full resize-y rounded-control border border-border bg-panel px-2.5 py-2 text-ui leading-relaxed text-fg outline-none focus:border-accent"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="tabular-nums text-meta text-fg-muted">
                Ctrl+Enter to save · Esc to cancel
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="stash-pressable inline-flex h-6 items-center gap-1 rounded-control border border-border bg-panel px-2 text-meta text-fg-muted hover:text-fg cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  className="stash-pressable inline-flex h-6 items-center gap-1 rounded-control bg-accent px-2.5 text-meta font-medium text-accent-fg cursor-pointer"
                >
                  <Check className="h-3 w-3" />
                  Save
                </button>
              </div>
            </div>
          </div>
        ) : noteContent.trim() ? (
          <MiniMarkdown
            content={noteContent}
            onToggleCheckbox={handleToggleChecklist}
          />
        ) : (
          <p className="text-ui italic text-fg-muted">Empty note.</p>
        )}
      </div>
    </div>
  );
});
