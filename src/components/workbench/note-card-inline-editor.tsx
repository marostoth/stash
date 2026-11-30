import {
  Check,
  Eye,
  Pencil,
  SlidersHorizontal,
  StickyNote,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { MiniMarkdownToolbar } from '@/components/ui/mini-markdown-toolbar';
import { Tip } from '@/components/ui/tooltip';
import { handleMarkdownTextareaKeyDown } from '@/lib/utils/markdown-editor';

interface NoteCardInlineEditorProps {
  title: string;
  body: string;
  onChangeTitle: (next: string) => void;
  onChangeBody: (next: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onOpenFullModal: () => void;
}

/**
 * In-place mini Markdown editor rendered directly inside an expanded NoteCardOverlay.
 * Pairs a clean borderless title row + Preview toggle, compact Markdown toolbar
 * (H1-H3, bold, italic, strike, code, lists, checklists, quotes, dividers, links),
 * standard Ctrl/Cmd shortcuts, and auto-growing textarea with smart Enter continuation.
 */
export function NoteCardInlineEditor({
  title,
  body,
  onChangeTitle,
  onChangeBody,
  onSave,
  onCancel,
  onOpenFullModal,
}: NoteCardInlineEditorProps) {
  const [previewMode, setPreviewMode] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(340, Math.max(112, el.scrollHeight))}px`;
  }, []);

  useLayoutEffect(() => {
    if (!previewMode) {
      resizeTextarea();
    }
  }, [previewMode, resizeTextarea]);

  useEffect(() => {
    if (previewMode) return;
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [previewMode]);

  return (
    <form
      aria-label="Edit note"
      data-dnd-no-drag="true"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className="space-y-2"
    >
      {/* Clean Title Row + Preview/Edit Toggle */}
      <div className="flex items-center gap-1.5 border-b border-hairline/80 pb-1.5">
        <StickyNote
          className="h-3.5 w-3.5 shrink-0 text-fg-muted"
          aria-hidden="true"
        />
        <input
          type="text"
          value={title}
          onChange={(e) => onChangeTitle(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              onSave();
            } else if (e.key === 'Enter') {
              e.preventDefault();
              setPreviewMode(false);
              requestAnimationFrame(() => textareaRef.current?.focus());
            }
          }}
          placeholder="Note heading..."
          aria-label="Note title"
          className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-fg placeholder:font-normal placeholder:text-fg-muted/65 focus:outline-none"
        />
        <Tip
          label={previewMode ? 'Back to editor' : 'Preview rendered Markdown'}
        >
          <button
            type="button"
            onClick={() => setPreviewMode((prev) => !prev)}
            className="inline-flex h-6 shrink-0 items-center gap-1 rounded-control border border-hairline bg-panel/75 px-1.5 font-mono text-[10px] text-fg-muted transition-colors hover:border-border hover:text-fg cursor-pointer"
          >
            {previewMode ? (
              <>
                <Pencil className="h-2.5 w-2.5" />
                <span>Edit</span>
              </>
            ) : (
              <>
                <Eye className="h-2.5 w-2.5" />
                <span>Preview</span>
              </>
            )}
          </button>
        </Tip>
      </div>

      {previewMode ? (
        <div className="min-h-[112px] max-h-[340px] overflow-y-auto py-1 pr-0.5">
          {body.trim().length > 0 ? (
            <MiniMarkdown content={body} compact interactive={false} />
          ) : (
            <p className="text-xs italic text-fg-muted">
              Nothing to preview yet.
            </p>
          )}
        </div>
      ) : (
        <>
          <MiniMarkdownToolbar
            textareaRef={textareaRef}
            value={body}
            onChange={(next) => {
              onChangeBody(next);
              requestAnimationFrame(resizeTextarea);
            }}
            onAfterFormat={resizeTextarea}
          />

          <textarea
            ref={textareaRef}
            value={body}
            onChange={(e) => {
              onChangeBody(e.target.value);
              resizeTextarea();
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                onSave();
                return;
              }
              handleMarkdownTextareaKeyDown(
                e,
                body,
                onChangeBody,
                resizeTextarea,
              );
            }}
            placeholder="Write Markdown, - [ ] checklists, 1. lists, or > quotes..."
            aria-label="Note Markdown body"
            className="min-h-[112px] w-full resize-none rounded-control bg-canvas/55 px-2 py-1.5 text-xs leading-relaxed text-fg placeholder:text-fg-muted/65 focus:bg-canvas/75 focus:outline-none focus:ring-1 focus:ring-border"
          />
        </>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-hairline/75 pt-2">
        <Tip label="Edit tags, collection, or full details">
          <button
            type="button"
            onClick={onOpenFullModal}
            className="inline-flex h-6 items-center gap-1 rounded-control px-1.5 font-mono text-[10px] text-fg-muted transition-colors hover:bg-card-hover hover:text-fg cursor-pointer"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>Tags &amp; Move</span>
          </button>
        </Tip>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-6 items-center gap-1 rounded-control px-2 text-[11px] text-fg-muted transition-colors hover:bg-card-hover hover:text-fg cursor-pointer"
          >
            <X className="h-3 w-3" />
            <span>Cancel</span>
          </button>
          <Tip label="Save note" keys={['Ctrl+Enter']}>
            <button
              type="submit"
              className="inline-flex h-6 items-center gap-1 rounded-control border border-accent/55 bg-accent/15 px-2.5 text-[11px] font-medium text-accent transition-colors hover:bg-accent/25 cursor-pointer"
            >
              <Check className="h-3 w-3" />
              <span>Save</span>
            </button>
          </Tip>
        </div>
      </div>
    </form>
  );
}
