import { useDragDropManager } from '@dnd-kit/react';
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { NoteAnchorRect } from '@/components/workbench/note-card-overlay';

const HOVER_EXPAND_DELAY_MS = 180;
const CLOSE_GRACE_MS = 70;

interface UseNoteCardHoverOptions {
  linkId: string;
  cardRef: RefObject<HTMLDivElement | null>;
  isDragging: boolean;
  selectionMode: boolean;
  vaporizing: boolean;
  allowSettlePulse: boolean;
}

/**
 * Manages Warframe Mod-style hover-intent expansion (`~180ms`), zero-flicker
 * resting-card <-> portal grace timer (`~70ms`), `overlayPresent` lifecycle
 * (preventing double-text ghosting while snapping shut), seat-in contraction
 * rebound on exit complete, and mid-drag portal preservation for `@dnd-kit`.
 */
export function useNoteCardHover({
  linkId,
  cardRef,
  isDragging,
  selectionMode,
  vaporizing,
  allowSettlePulse,
}: UseNoteCardHoverOptions) {
  const manager = useDragDropManager();
  const [expanded, setExpanded] = useState(false);
  const [overlayPresent, setOverlayPresent] = useState(false);
  const [keepMountedForDrag, setKeepMountedForDrag] = useState(false);
  const [anchorRect, setAnchorRect] = useState<NoteAnchorRect | null>(null);
  const [contractPulse, setContractPulse] = useState(false);
  const [otherDragActive, setOtherDragActive] = useState(false);

  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contractTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerInCardRef = useRef(false);
  const pointerInOverlayRef = useRef(false);
  const expandedRef = useRef(false);
  expandedRef.current = expanded;
  const shouldSettleOnExitRef = useRef(false);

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

  const triggerSettlePulse = useCallback(() => {
    if (!allowSettlePulse) return;
    setContractPulse(true);
    if (contractTimerRef.current) clearTimeout(contractTimerRef.current);
    contractTimerRef.current = setTimeout(() => {
      setContractPulse(false);
      contractTimerRef.current = null;
    }, 130);
  }, [allowSettlePulse]);

  const dismissImmediate = useCallback(() => {
    clearTimers();
    pointerInCardRef.current = false;
    pointerInOverlayRef.current = false;
    shouldSettleOnExitRef.current = false;
    setKeepMountedForDrag(false);
    if (expandedRef.current) {
      setExpanded(false);
    }
    setOverlayPresent(false);
  }, [clearTimers]);

  const dismissWithSettle = useCallback(() => {
    clearTimers();
    pointerInCardRef.current = false;
    pointerInOverlayRef.current = false;
    if (expandedRef.current) {
      shouldSettleOnExitRef.current = true;
      setExpanded(false);
    }
  }, [clearTimers]);

  const scheduleClose = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      if (
        !pointerInCardRef.current &&
        !pointerInOverlayRef.current &&
        expandedRef.current
      ) {
        shouldSettleOnExitRef.current = true;
        setExpanded(false);
      }
    }, CLOSE_GRACE_MS);
  }, []);

  const handleOverlayExitComplete = useCallback(() => {
    setOverlayPresent(false);
    if (shouldSettleOnExitRef.current) {
      shouldSettleOnExitRef.current = false;
      triggerSettlePulse();
    }
  }, [triggerSettlePulse]);

  // Keep this card's overlay mounted (hidden) when dragging IT so @dnd-kit's
  // active handleRef isn't torn down mid-gesture; dismiss cleanly for other drags.
  useEffect(() => {
    if (!manager) return;
    const ownSortableId = `link:${linkId}`;
    const onStart = (event: {
      operation?: { source?: { id?: string | number } | null };
    }) => {
      const sourceId = event.operation?.source?.id;
      if (sourceId === ownSortableId) {
        clearTimers();
        if (expandedRef.current) {
          setKeepMountedForDrag(true);
        }
        return;
      }
      setOtherDragActive(true);
      dismissImmediate();
    };
    const onEnd = () => {
      setOtherDragActive(false);
      setKeepMountedForDrag(false);
      if (expandedRef.current) {
        shouldSettleOnExitRef.current = false;
        setExpanded(false);
        setOverlayPresent(false);
      }
    };
    const offStart = manager.monitor.addEventListener('dragstart', onStart);
    const offEnd = manager.monitor.addEventListener('dragend', onEnd);
    return () => {
      offStart();
      offEnd();
    };
  }, [clearTimers, dismissImmediate, linkId, manager]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (contractTimerRef.current) clearTimeout(contractTimerRef.current);
    };
  }, [clearTimers]);

  const handleCardPointerEnter = useCallback(() => {
    pointerInCardRef.current = true;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (expandedRef.current) return;
    if (isDragging || otherDragActive || selectionMode || vaporizing) return;

    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = null;
      if (!pointerInCardRef.current || manager?.dragOperation.status.dragging) {
        return;
      }
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      setAnchorRect({
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
      shouldSettleOnExitRef.current = false;
      setOverlayPresent(true);
      setExpanded(true);
    }, HOVER_EXPAND_DELAY_MS);
  }, [
    cardRef,
    isDragging,
    manager,
    otherDragActive,
    selectionMode,
    vaporizing,
  ]);

  const handleCardPointerLeave = useCallback(() => {
    pointerInCardRef.current = false;
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (expandedRef.current && !isDragging && !keepMountedForDrag) {
      scheduleClose();
    }
  }, [isDragging, keepMountedForDrag, scheduleClose]);

  const handleOverlayPointerEnter = useCallback(() => {
    pointerInOverlayRef.current = true;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const handleOverlayPointerLeave = useCallback(() => {
    pointerInOverlayRef.current = false;
    if (!isDragging && !keepMountedForDrag) {
      scheduleClose();
    }
  }, [isDragging, keepMountedForDrag, scheduleClose]);

  const isOverlayOpen =
    (expanded || keepMountedForDrag) && !otherDragActive && !vaporizing;
  const isDragGhostHidden = isDragging || keepMountedForDrag;

  return {
    isOverlayOpen,
    isDragGhostHidden,
    overlayPresent: overlayPresent || isOverlayOpen,
    anchorRect,
    contractPulse,
    dismissImmediate,
    dismissWithSettle,
    handleOverlayExitComplete,
    handleCardPointerEnter,
    handleCardPointerLeave,
    handleOverlayPointerEnter,
    handleOverlayPointerLeave,
  };
}
