import {
  Check,
  Crosshair,
  ExternalLink,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { LinkFavicon } from '@/components/LinkFavicon';
import { MiniMarkdown } from '@/components/ui/mini-markdown';
import { MiniMarkdownToolbar } from '@/components/ui/mini-markdown-toolbar';
import { Tip } from '@/components/ui/tooltip';
import { CopyNoteButton } from '@/components/workbench/copy-note-button';
import { NoteBackdropScrim } from '@/components/workbench/note-backdrop-scrim';
import type { NoteAnchorRect } from '@/components/workbench/note-card-overlay';
import { useCopyNoteText } from '@/hooks/use-copy-note-text';
import { resolveNoteOverlayMotion } from '@/lib/motion/presets';
import type { CardDensity, LinkItem, MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { handleMarkdownTextareaKeyDown } from '@/lib/utils/markdown-editor';
import { extractDomain, toSafeHref } from '@/lib/utils/url';

interface AttachedNoteOverlayProps {
  open: boolean;
  skipEnterAnim: boolean;
  editing: boolean;
  anchorRect: NoteAnchorRect | null;
  density: CardDensity;
  link: LinkItem;
  motionMode: MotionMode;
  soundEffects: boolean;
  onOverlayPointerEnter: () => void;
  onOverlayPointerLeave: () => void;
  onDismissImmediate: () => void;
  onDismissWithSettle: () => void;
  onExitComplete: () => void;
  onStartInlineEdit: () => void;
  onSaveInlineEdit: (nextNote: string) => void;
  onCancelInlineEdit: () => void;
  onLocate: () => void;
  onOpenLink: () => void;
  onClearNote: () => void;
  onToggleChecklist: (lineIndex: number, nextChecked: boolean) => void;
}

const SAFE_TOP_PX = 64;
const SAFE_BOTTOM_MARGIN_PX = 16;

function computeMetrics(
  anchor: NoteAnchorRect,
  naturalHeight: number,
  lockedDeltaY: number | null,
) {
  const vh = window.innerHeight;
  const restTop = Math.round(anchor.top);
  const restHeight = Math.round(anchor.height);
  const maxAllowed = Math.max(restHeight, vh - SAFE_TOP_PX - 24);
  const totalNatural = Math.ceil(naturalHeight + 2);
  const expandedHeight = Math.round(
    Math.max(restHeight, Math.min(totalNatural, maxAllowed)),
  );
  const needsScroll = totalNatural > maxAllowed;
  const baseTop =
    lockedDeltaY !== null ? Math.round(restTop + lockedDeltaY) : restTop;
  const overflowBottom =
    baseTop + expandedHeight - (vh - SAFE_BOTTOM_MARGIN_PX);
  const targetTop =
    overflowBottom > 0
      ? Math.round(Math.max(SAFE_TOP_PX, baseTop - overflowBottom))
      : baseTop;
  return {
    expandedHeight,
    deltaY: Math.round(targetTop - restTop),
    needsScroll,
  };
}

/**
 * Portaled downward-expanding flat 2D reader & inline editor for Attached Link
 * Notes inside the virtual `Notes` Space (170ms EASE_OUT / 130ms EASE_IN,
 * integer pixels, `z-40` backdrop scrim, untouched `MiniMarkdownToolbar`).
 */
export function AttachedNoteOverlay({
  open,
  skipEnterAnim,
  editing,
  anchorRect,
  density,
  link,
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
  onLocate,
  onOpenLink,
  onClearNote,
  onToggleChecklist,
}: AttachedNoteOverlayProps) {
  const portalBoxRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [metrics, setMetrics] = useState<{
    expandedHeight: number;
    deltaY: number;
    needsScroll: boolean;
  } | null>(null);
  const [draft, setDraft] = useState(link.cardNote ?? '');
  const { copied, copyText } = useCopyNoteText(soundEffects, motionMode);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const lockedDeltaYRef = useRef<number | null>(null);
  const currentDeltaYRef = useRef(0);
  currentDeltaYRef.current = metrics?.deltaY ?? 0;

  useEffect(() => {
    if (!editing) setDraft(link.cardNote ?? '');
  }, [editing, link.cardNote]);

  useLayoutEffect(() => {
    if (editing) {
      if (lockedDeltaYRef.current === null) {
        lockedDeltaYRef.current = currentDeltaYRef.current;
      }
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(260, Math.max(96, el.scrollHeight))}px`;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
    } else {
      lockedDeltaYRef.current = null;
    }
  }, [editing]);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(260, Math.max(96, el.scrollHeight))}px`;
  }, []);

  const remeasure = useCallback(() => {
    if (!open || !anchorRect) return;
    const el = contentRef.current;
    const naturalHeight = el
      ? Math.max(el.offsetHeight, el.scrollHeight)
      : anchorRect.height;
    setMetrics(
      computeMetrics(
        anchorRect,
        naturalHeight,
        editing ? lockedDeltaYRef.current : null,
      ),
    );
  }, [anchorRect, editing, open]);

  useLayoutEffect(() => {
    if (!open || !anchorRect) return;
    remeasure();
    const el = contentRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(remeasure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [anchorRect, open, remeasure]);

  useEffect(() => {
    if (!open) return;
    const onScroll = (event: Event) => {
      if (editing) return;
      if (
        event.target instanceof Node &&
        portalBoxRef.current?.contains(event.target)
      ) {
        return;
      }
      onDismissImmediate();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!editing) return;
      if (
        event.target instanceof Node &&
        portalBoxRef.current?.contains(event.target)
      ) {
        return;
      }
      onSaveInlineEdit(draftRef.current);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        // Only the topmost overlay may react to this Escape.
        event.stopImmediatePropagation();
        if (editing) onCancelInlineEdit();
        else onDismissWithSettle();
      }
    };
    // Never throw away an in-progress edit because the window was resized.
    const onResize = () => {
      if (!editing) onDismissImmediate();
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [
    editing,
    onCancelInlineEdit,
    onDismissImmediate,
    onDismissWithSettle,
    onSaveInlineEdit,
    open,
  ]);

  if (typeof document === 'undefined') return null;

  const isMicro = density === 'micro';
  const restHeight = Math.round(anchorRect?.height ?? 108);
  const targetHeight = Math.round(metrics?.expandedHeight ?? restHeight);
  const targetDeltaY = Math.round(metrics?.deltaY ?? 0);
  const isLightTheme = document.documentElement.dataset.themeMode === 'light';
  const elevatedShadow = isLightTheme
    ? 'inset 0 1px 0 rgba(15, 23, 42, 0.08), 0 18px 40px -12px rgba(15, 23, 42, 0.2)' // ui-ok: shadows
    : 'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 22px 48px -12px rgba(0, 0, 0, 0.62)'; // ui-ok: shadows
  const flatShadow = '0 0 0 0 rgba(0, 0, 0, 0)'; // ui-ok: shadows

  const overlayMotion = resolveNoteOverlayMotion({
    mode: motionMode,
    restHeight,
    targetHeight,
    targetDeltaY,
    elevatedShadow,
    flatShadow,
    editing,
    hiddenForDrag: false,
    skipEnterAnim,
  });
  const domain = extractDomain(link.url);

  return (
    <>
      <NoteBackdropScrim
        open={Boolean(open && anchorRect)}
        motionMode={motionMode}
        skipEnterAnim={skipEnterAnim}
      />
      {createPortal(
        <AnimatePresence
          onExitComplete={() => {
            setMetrics(null);
            onExitComplete();
          }}
        >
          {open && anchorRect && (
            <div
              key="attached-note-portal"
              ref={portalBoxRef}
              data-stash-popover-open={editing ? 'true' : undefined}
              role="dialog"
              aria-label={`Note on ${link.title || 'link'}`}
              onKeyDown={editing ? (e) => e.stopPropagation() : undefined}
              onPointerEnter={onOverlayPointerEnter}
              onPointerLeave={onOverlayPointerLeave}
              style={{
                position: 'fixed',
                top: Math.round(anchorRect.top),
                left: Math.round(anchorRect.left),
                width: Math.round(anchorRect.width),
              }}
              className="z-50"
            >
              <motion.div
                style={{ transformOrigin: 'top center' }}
                initial={overlayMotion.initial}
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
                        opacity: motionMode === 'reduced' ? 0 : 1,
                      }
                }
                exit={overlayMotion.exit}
                transition={overlayMotion.transition}
                className={cn(
                  'stash-surface-bevel relative rounded-card border border-border bg-[var(--stash-card)]',
                  editing ? 'overflow-visible' : 'overflow-hidden',
                )}
              >
                <div ref={contentRef} className="relative z-10">
                  {/* Parent-link header strip */}
                  <div className="flex items-center justify-between gap-2 rounded-t-card border-b border-hairline bg-panel/75 px-3 py-2">
                    <Tip label={`${link.title} — ${domain}`}>
                      <a
                        href={toSafeHref(link.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={onOpenLink}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left hover:text-accent"
                      >
                        <LinkFavicon
                          url={link.url}
                          faviconUrl={link.faviconUrl}
                          size="sm"
                        />
                        <span className="min-w-0 truncate text-ui font-semibold text-fg">
                          {link.title}
                        </span>
                      </a>
                    </Tip>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <Tip label={`Open ${domain}`}>
                        <a
                          href={toSafeHref(link.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={onOpenLink}
                          aria-label={`Open ${link.title}`}
                          className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted hover:bg-card-hover hover:text-fg"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Tip>
                      <Tip label="Locate card in its Space">
                        <button
                          type="button"
                          onClick={onLocate}
                          aria-label={`Locate ${link.title} in its Space`}
                          className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted hover:bg-card-hover hover:text-accent cursor-pointer"
                        >
                          <Crosshair className="h-3 w-3" />
                        </button>
                      </Tip>
                      {!editing && (
                        <CopyNoteButton
                          copied={copied}
                          label={`Copy note on ${link.title}`}
                          onCopy={() => void copyText(link.cardNote ?? '')}
                        />
                      )}
                      {!editing && (
                        <Tip label="Edit note">
                          <button
                            type="button"
                            onClick={onStartInlineEdit}
                            aria-label={`Edit note for ${link.title}`}
                            className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted hover:bg-card-hover hover:text-fg cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </Tip>
                      )}
                      <Tip label="Clear note (keeps link)">
                        <button
                          type="button"
                          onClick={onClearNote}
                          aria-label={`Clear note on ${link.title}`}
                          className="stash-pressable inline-flex h-6 w-6 items-center justify-center rounded-control text-fg-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </Tip>
                    </div>
                  </div>

                  {/* Body */}
                  <div className={cn(isMicro ? 'p-2.5' : 'p-3')}>
                    {editing ? (
                      <div className="space-y-2">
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
                              onSaveInlineEdit(draftRef.current);
                              return;
                            }
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              onCancelInlineEdit();
                              return;
                            }
                            handleMarkdownTextareaKeyDown(
                              e,
                              draftRef.current,
                              setDraft,
                              resizeTextarea,
                            );
                          }}
                          aria-label={`Edit attached note for ${link.title}`}
                          className="min-h-[96px] w-full resize-none rounded-control border border-hairline bg-canvas/80 px-2.5 py-2 text-ui leading-relaxed text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                        />
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="tabular-nums text-meta text-fg-muted">
                            Cmd/Ctrl+Enter · Esc cancel
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={onCancelInlineEdit}
                              className="stash-pressable inline-flex h-6 items-center gap-1 rounded-control px-2 text-meta text-fg-muted hover:bg-card-hover hover:text-fg cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                              <span>Cancel</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onSaveInlineEdit(draftRef.current)}
                              className="stash-pressable inline-flex h-6 items-center gap-1 rounded-control border border-accent/50 bg-accent/14 px-2.5 text-meta font-medium text-accent hover:bg-accent/22 cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              <span>Save</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={cn(
                          metrics?.needsScroll && 'overflow-y-auto pr-0.5',
                        )}
                        style={
                          metrics?.needsScroll
                            ? { maxHeight: Math.max(96, targetHeight - 64) }
                            : undefined
                        }
                      >
                        <MiniMarkdown
                          content={link.cardNote ?? ''}
                          onToggleCheckbox={onToggleChecklist}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
