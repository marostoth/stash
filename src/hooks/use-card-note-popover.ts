import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { clearAttachedCardNoteWithUndo } from '@/components/workbench/card-note-undo-toast';
import { playTagPop, playUncheck } from '@/lib/audio/foley';
import { markOverlayClosed, shouldSkipHoverDelay } from '@/lib/motion/presets';
import { stashRepo } from '@/lib/storage/repo';
import type { LinkItem, MotionMode } from '@/lib/types/stash';
import { setMarkdownCheckboxLine } from '@/lib/utils/mini-markdown';
import { isStashPopoverOpen } from '@/lib/utils/popover-guard';

export const CARD_NOTE_POPOVER_WIDTH_PX = 320;
const HOVER_REVEAL_DELAY_MS = 120;
const HOVER_OPEN_DELAY_MS = 60;
const HOVER_CLOSE_GRACE_MS = 140;
const POPOVER_ESTIMATED_HEIGHT_PX = 256;
const VIEWPORT_MARGIN_PX = 12;

export interface PopoverCoords {
  top: number;
  left: number;
  placement: 'below' | 'above';
}

interface UseCardNotePopoverOptions {
  link: LinkItem;
  cardHovered: boolean;
  soundEffects: boolean;
  motionMode: MotionMode;
  onPopoverOpenChange?: (open: boolean) => void;
  /** Goes up by one each time N is pressed on the card (spec 002). */
  keyboardOpenSignal?: number;
}

/**
 * Manages the hover-to-preview, click-to-pin/edit, viewport positioning,
 * click-away auto-save, and checklist persistence lifecycle for CardNotePopover.
 */
export function useCardNotePopover({
  link,
  cardHovered,
  soundEffects,
  motionMode,
  onPopoverOpenChange,
  keyboardOpenSignal = 0,
}: UseCardNotePopoverOptions) {
  const cardNoteText = link.cardNote ?? '';
  const hasCardNote = cardNoteText.trim().length > 0;
  const [hoverRevealed, setHoverRevealed] = useState(false);
  const [open, setOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [skipEnterAnim, setSkipEnterAnim] = useState(false);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [draft, setDraft] = useState(cardNoteText);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  // The card that opened the note from the keyboard; focus goes back on close.
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const hoverOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerInTriggerRef = useRef(false);
  const pointerInPopoverRef = useRef(false);
  const openRef = useRef(open);
  openRef.current = open;
  const pinnedOpenRef = useRef(pinnedOpen);
  pinnedOpenRef.current = pinnedOpen;
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const draftRef = useRef(draft);
  draftRef.current = draft;
  // True only after the user typed/formatted in this open session. Closing an
  // untouched popover must never overwrite edits made in another tab / Side Panel.
  const dirtyRef = useRef(false);

  const updateDraft = useCallback((next: string) => {
    dirtyRef.current = true;
    setDraft(next);
  }, []);

  const clearHoverTimers = useCallback(() => {
    if (hoverOpenTimerRef.current) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearHoverTimers, [clearHoverTimers]);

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

    const rawLeft = rect.right - CARD_NOTE_POPOVER_WIDTH_PX;
    const left = Math.round(
      Math.max(
        VIEWPORT_MARGIN_PX,
        Math.min(rawLeft, vw - CARD_NOTE_POPOVER_WIDTH_PX - VIEWPORT_MARGIN_PX),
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

    setCoords({ top, left, placement: openAbove ? 'above' : 'below' });
  }, []);

  /** Back to the card, unless the user already moved focus somewhere else. */
  const restoreKeyboardFocus = useCallback(() => {
    const opener = returnFocusRef.current;
    returnFocusRef.current = null;
    if (!opener) return;
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (
        !active ||
        active === document.body ||
        popoverRef.current?.contains(active)
      ) {
        opener.focus({ preventScroll: true });
      }
    });
  }, []);

  const persistAndClose = useCallback(
    async (valueToSave: string) => {
      clearHoverTimers();
      pointerInTriggerRef.current = false;
      pointerInPopoverRef.current = false;
      if (openRef.current) markOverlayClosed();
      setPinnedOpen(false);
      setOpen(false);
      onPopoverOpenChange?.(false);
      restoreKeyboardFocus();
      const wasDirty = dirtyRef.current;
      dirtyRef.current = false;
      if (!wasDirty) return;
      const trimmed = valueToSave.trim();
      if (trimmed === cardNoteText.trim()) return;
      if (!trimmed) {
        // Emptying an existing note is a clear: offer Undo.
        clearAttachedCardNoteWithUndo(link, soundEffects);
        return;
      }
      await stashRepo.updateLink(link.id, { cardNote: trimmed });
    },
    [
      cardNoteText,
      clearHoverTimers,
      link,
      onPopoverOpenChange,
      restoreKeyboardFocus,
      soundEffects,
    ],
  );

  const scheduleHoverClose = useCallback(() => {
    if (hoverCloseTimerRef.current) clearTimeout(hoverCloseTimerRef.current);
    hoverCloseTimerRef.current = setTimeout(() => {
      hoverCloseTimerRef.current = null;
      if (
        !pointerInTriggerRef.current &&
        !pointerInPopoverRef.current &&
        !pinnedOpenRef.current &&
        tabRef.current === 'preview' &&
        openRef.current
      ) {
        markOverlayClosed();
        setOpen(false);
        onPopoverOpenChange?.(false);
      }
    }, HOVER_CLOSE_GRACE_MS);
  }, [onPopoverOpenChange]);

  const handleTriggerPointerEnter = () => {
    pointerInTriggerRef.current = true;
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    if (!hasCardNote || openRef.current) return;
    if (hoverOpenTimerRef.current) clearTimeout(hoverOpenTimerRef.current);

    const openHoverPreview = (instant: boolean) => {
      // Never hover-open a second note while an editor/pinned note is open.
      if (isStashPopoverOpen()) return;
      computeCoords();
      setSkipEnterAnim(instant);
      dirtyRef.current = false;
      setDraft(cardNoteText);
      setTab('preview');
      setPinnedOpen(false);
      setOpen(true);
      onPopoverOpenChange?.(true);
    };

    if (shouldSkipHoverDelay()) {
      openHoverPreview(true);
      return;
    }

    hoverOpenTimerRef.current = setTimeout(() => {
      hoverOpenTimerRef.current = null;
      if (!pointerInTriggerRef.current || openRef.current) return;
      openHoverPreview(false);
    }, HOVER_OPEN_DELAY_MS);
  };

  const handleTriggerPointerLeave = () => {
    pointerInTriggerRef.current = false;
    if (hoverOpenTimerRef.current) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (openRef.current && !pinnedOpenRef.current) {
      scheduleHoverClose();
    }
  };

  const handlePopoverPointerEnter = () => {
    pointerInPopoverRef.current = true;
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const handlePopoverPointerLeave = () => {
    pointerInPopoverRef.current = false;
    if (openRef.current && !pinnedOpenRef.current) {
      scheduleHoverClose();
    }
  };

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
        // Only the topmost overlay may react to this Escape.
        event.stopImmediatePropagation();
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
    clearHoverTimers();
    if (open) {
      if (!pinnedOpen && hasCardNote && tab === 'preview') {
        setPinnedOpen(true);
        setTab('edit');
        return;
      }
      void persistAndClose(draftRef.current);
      return;
    }
    computeCoords();
    setSkipEnterAnim(false);
    dirtyRef.current = false;
    setDraft(cardNoteText);
    setTab(hasCardNote ? 'preview' : 'edit');
    setPinnedOpen(true);
    setOpen(true);
    onPopoverOpenChange?.(true);
  };

  // N on the card opens the note to edit, as a click on the note button does.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs only when N is pressed
  useEffect(() => {
    if (keyboardOpenSignal === 0 || openRef.current) return;
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    clearHoverTimers();
    computeCoords();
    setSkipEnterAnim(false);
    dirtyRef.current = false;
    setDraft(cardNoteText);
    setTab('edit');
    setPinnedOpen(true);
    setOpen(true);
    onPopoverOpenChange?.(true);
  }, [keyboardOpenSignal]);

  const handleToggleTab = () => {
    setTab((prev) => {
      const next = prev === 'edit' ? 'preview' : 'edit';
      if (next === 'edit') setPinnedOpen(true);
      return next;
    });
  };

  const handleToggleChecklist = (lineIndex: number, nextChecked: boolean) => {
    const updated = setMarkdownCheckboxLine(
      draftRef.current,
      lineIndex,
      nextChecked,
    );
    setDraft(updated);
    if (nextChecked) {
      playTagPop(soundEffects, motionMode);
    } else {
      playUncheck(soundEffects);
    }
    if (dirtyRef.current) {
      // Unsaved typing in this popover: its line numbers may differ from the
      // stored text, so keep the user's own draft as the source of truth.
      void stashRepo.updateLink(link.id, { cardNote: updated });
      return;
    }
    void stashRepo.setChecklistLine(
      link.id,
      'cardNote',
      lineIndex,
      nextChecked,
    );
  };

  const handleClear = async () => {
    clearHoverTimers();
    if (openRef.current) markOverlayClosed();
    dirtyRef.current = false;
    setDraft('');
    setPinnedOpen(false);
    setOpen(false);
    onPopoverOpenChange?.(false);
    if (hasCardNote) {
      clearAttachedCardNoteWithUndo(link, soundEffects);
    }
  };

  return {
    hasCardNote,
    visible: hasCardNote || hoverRevealed || open,
    open,
    pinnedOpen,
    skipEnterAnim,
    tab,
    draft,
    setDraft: updateDraft,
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
  };
}
