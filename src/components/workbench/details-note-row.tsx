import { useDraggable } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  Pencil,
  Star,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { memo, useState } from 'react';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { Tip } from '@/components/ui/tooltip';
import { showDeletedLinkToast } from '@/components/workbench/card-effects';
import type { DetailsRowDragMode } from '@/components/workbench/details-row';
import { SmoothCollapse } from '@/components/workbench/smooth-collapse';
import {
  playDelete,
  playHoverRiffle,
  playTagPop,
  playUncheck,
} from '@/lib/audio/foley';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { HighlightText } from '@/lib/utils/highlight-match';
import { extractNotePreviewText } from '@/lib/utils/mini-markdown';
import { useUiStore } from '@/store/ui-store';

interface DetailsNoteRowProps {
  link: LinkItem;
  index: number;
  dragMode: DetailsRowDragMode;
  contextLabel?: string;
  motionMode: MotionMode;
  soundEffects: boolean;
}

interface DetailsNoteRowViewProps extends DetailsNoteRowProps {
  rowRef?: (element: Element | null) => void;
  handleRef?: (element: Element | null) => void;
  isDragging: boolean;
  isDropTarget: boolean;
}

function DetailsNoteRowView({
  link,
  dragMode,
  contextLabel,
  motionMode,
  soundEffects,
  rowRef,
  handleRef,
  isDragging,
  isDropTarget,
}: DetailsNoteRowViewProps) {
  const openEditLink = useUiStore((s) => s.openEditLink);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const [expanded, setExpanded] = useState(false);

  const isStarred = link.starred === true;
  const displayTitle = link.title.trim() || 'Note';
  const previewLine = extractNotePreviewText(link.note);

  const handleToggleStar = async (event: React.MouseEvent) => {
    event.stopPropagation();
    const nextStarred = !isStarred;
    const res = await stashRepo.updateLink(link.id, { starred: nextStarred });
    if (res.ok && nextStarred) {
      playTagPop(soundEffects, motionMode);
    }
  };

  const handleToggleChecklist = (lineIndex: number, nextChecked: boolean) => {
    if (nextChecked) playTagPop(soundEffects, motionMode);
    else playUncheck(soundEffects);
    void stashRepo.setChecklistLine(link.id, 'note', lineIndex, nextChecked);
  };

  const handleDelete = async (event: React.MouseEvent) => {
    event.stopPropagation();
    const snapshot: LinkItem = { ...link, tags: [...link.tags] };
    const deleted = await stashRepo.deleteLink(snapshot.id);
    if (!deleted) return;
    playDelete(soundEffects);
    showDeletedLinkToast(snapshot, { soundEffects, motionMode });
  };

  return (
    <div
      ref={rowRef}
      data-link-id={link.id}
      data-vfx-occluder="true"
      onPointerEnter={(event) => {
        if (!isDragging && event.pointerType !== 'touch') {
          playHoverRiffle(soundEffects, motionMode);
        }
      }}
      className={cn(
        'group/row relative border-t border-hairline bg-[color-mix(in_srgb,var(--stash-card)_94%,var(--stash-accent)_4%)] transition-colors hover:bg-card-hover/85',
        isDragging && 'opacity-40',
        isDropTarget && 'bg-elevated ring-1 ring-inset ring-accent/45',
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1.5 left-0 w-[2.5px] rounded-r-full bg-accent/60"
      />

      <div className="flex items-center gap-2 px-3 py-2">
        {dragMode !== 'none' ? (
          <Tip label="Drag to reorder or move note">
            <button
              ref={handleRef}
              type="button"
              aria-label={`Drag ${displayTitle}`}
              className="inline-flex h-6 w-5 shrink-0 items-center justify-center rounded text-fg-muted/50 transition-colors hover:bg-panel hover:text-fg cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          </Tip>
        ) : (
          <span className="w-5 shrink-0" aria-hidden="true" />
        )}

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 rounded-control"
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
          )}
          <StickyNote className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span className="max-w-[220px] shrink-0 truncate text-xs font-semibold text-fg">
            <HighlightText text={displayTitle} query={searchQuery} />
          </span>
          {!expanded && previewLine && (
            <span className="min-w-0 flex-1 truncate text-xs text-fg-muted">
              <HighlightText text={previewLine} query={searchQuery} />
            </span>
          )}
          {expanded && <span className="flex-1" />}
          {contextLabel && (
            <span className="hidden shrink-0 rounded-pill border border-hairline bg-canvas/75 px-2 py-0.5 font-mono text-[10px] text-fg-muted sm:inline-block">
              {contextLabel}
            </span>
          )}
        </button>

        {link.tags.length > 0 && (
          <div className="hidden shrink-0 items-center gap-1 lg:flex">
            {link.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-pill border border-hairline bg-panel px-1.5 py-0.25 font-mono text-[10px] text-fg-muted"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-0.5">
          <Tip label={isStarred ? 'Remove star' : 'Star note'}>
            <button
              type="button"
              onClick={(e) => void handleToggleStar(e)}
              aria-label={
                isStarred ? `Unstar ${displayTitle}` : `Star ${displayTitle}`
              }
              className={cn(
                'inline-flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-panel cursor-pointer',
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
          <Tip label="Edit note">
            <button
              type="button"
              onClick={() => openEditLink(link)}
              aria-label={`Edit ${displayTitle}`}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-fg-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
            </button>
          </Tip>
          <Tip label="Delete (Undo available)">
            <button
              type="button"
              onClick={(e) => void handleDelete(e)}
              aria-label={`Delete ${displayTitle}`}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-fg-muted transition-colors hover:bg-danger/15 hover:text-danger cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </Tip>
        </div>
      </div>

      <SmoothCollapse open={expanded} motionMode={motionMode}>
        <div className="border-t border-hairline/70 bg-canvas/45 px-10 py-2.5">
          {link.note.trim() ? (
            <MiniMarkdown
              content={link.note}
              onToggleCheckbox={handleToggleChecklist}
            />
          ) : (
            <p className="text-xs italic text-fg-muted">Empty note.</p>
          )}
        </div>
      </SmoothCollapse>
    </div>
  );
}

function SortableDetailsNoteRow(props: DetailsNoteRowProps) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: `link:${props.link.id}`,
    group: props.link.collectionId,
    type: 'link',
    accept: ['link', 'open-tab'],
    index: props.index,
    data: {
      kind: 'link' as const,
      link: props.link,
      collectionId: props.link.collectionId,
      index: props.index,
    },
  });

  return (
    <DetailsNoteRowView
      {...props}
      rowRef={ref}
      handleRef={handleRef}
      isDragging={isDragging}
      isDropTarget={isDropTarget}
    />
  );
}

function DraggableDetailsNoteRow(props: DetailsNoteRowProps) {
  const { ref, handleRef, isDragging } = useDraggable({
    id: `link:${props.link.id}`,
    type: 'link',
    data: {
      kind: 'link' as const,
      link: props.link,
      collectionId: props.link.collectionId,
      index: props.index,
    },
  });

  return (
    <DetailsNoteRowView
      {...props}
      rowRef={ref}
      handleRef={handleRef}
      isDragging={isDragging}
      isDropTarget={false}
    />
  );
}

export const DetailsNoteRow = memo(function DetailsNoteRow(
  props: DetailsNoteRowProps,
) {
  if (props.dragMode === 'collection') {
    return <SortableDetailsNoteRow {...props} />;
  }
  if (props.dragMode === 'cross-only') {
    return <DraggableDetailsNoteRow {...props} />;
  }
  return (
    <DetailsNoteRowView {...props} isDragging={false} isDropTarget={false} />
  );
});
