import { ArrowUpDown, Check, Pencil, Star, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import type * as React from 'react';
import { useCallback, useRef, useState } from 'react';
import { Tip } from '@/components/ui/tooltip';
import { MOVE_LABELS } from '@/config/card-move';
import { INSTANT_TRANSITION, isTactileMotion } from '@/lib/motion/presets';
import type { MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';

/** 28px square tile shifted by 27px so adjacent 1px borders overlap into one hairline */
const SLOT_STEP_PX = 27;

const OPEN_EASE = [0.22, 0.9, 0.3, 1] as const;
const CLOSE_EASE = [0.4, 0, 0.2, 1] as const;

/**
 * Opens the drawer while the pointer is anywhere on the card (spec 001).
 * `onOpen` runs only when a button is pointed at or focused, so resting on
 * the card still shows the hover preview.
 */
export function useActionDrawerHover(onOpen: () => void) {
  const [expanded, setExpanded] = useState(false);
  const expandedRef = useRef(false);
  const overButtonRef = useRef(false);
  const focusInsideRef = useRef(false);

  const setExpandedSync = useCallback((next: boolean) => {
    if (next === expandedRef.current) return;
    expandedRef.current = next;
    setExpanded(next);
  }, []);

  const handleCardPointerMove = useCallback(() => {
    setExpandedSync(true);
  }, [setExpandedSync]);

  const handleCardPointerLeave = useCallback(() => {
    overButtonRef.current = false;
    if (!focusInsideRef.current) {
      setExpandedSync(false);
    }
  }, [setExpandedSync]);

  const handleEnterButton = useCallback(() => {
    overButtonRef.current = true;
    setExpandedSync(true);
    onOpen();
  }, [onOpen, setExpandedSync]);

  const handleLeaveButton = useCallback(() => {
    overButtonRef.current = false;
  }, []);

  const handleFocusWithin = useCallback(() => {
    focusInsideRef.current = true;
    setExpandedSync(true);
    onOpen();
  }, [onOpen, setExpandedSync]);

  const handleBlurWithin = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
        return;
      }
      focusInsideRef.current = false;
      if (!overButtonRef.current) {
        setExpandedSync(false);
      }
    },
    [setExpandedSync],
  );

  const collapseNow = useCallback(() => {
    overButtonRef.current = false;
    focusInsideRef.current = false;
    setExpandedSync(false);
  }, [setExpandedSync]);

  return {
    expanded,
    handleCardPointerMove,
    handleCardPointerLeave,
    handleEnterButton,
    handleLeaveButton,
    handleFocusWithin,
    handleBlurWithin,
    collapseNow,
  };
}

export type ActionDrawerHoverController = ReturnType<
  typeof useActionDrawerHover
>;

interface CardActionDrawerProps {
  linkTitle: string;
  starred: boolean;
  checked: boolean;
  motionMode: MotionMode;
  drawer: ActionDrawerHoverController;
  onToggleChecked: () => void;
  onToggleStar: () => void;
  onEdit: () => void;
  onDelete: () => void;
  /** Opens the move menu (spec 003). */
  onMove: () => void;
}

/**
 * Mechanical L-shaped card action drawer:
 * - Pointing anywhere on the card cascades Edit → Done outward to the left
 *   from underneath Star/each other, then drops Delete straight below Star.
 * - Leaving reverses the fold cleanly (Delete up first, then Done/Edit under Star).
 */
export function CardActionDrawer({
  linkTitle,
  starred,
  checked,
  motionMode,
  drawer,
  onToggleChecked,
  onToggleStar,
  onEdit,
  onDelete,
  onMove,
}: CardActionDrawerProps) {
  const {
    expanded,
    handleEnterButton: onEnterButton,
    handleLeaveButton: onLeaveButton,
    handleFocusWithin: onFocusWithin,
    handleBlurWithin: onBlurWithin,
    collapseNow: onCollapse,
  } = drawer;
  const tactile = isTactileMotion(motionMode);
  const fallbackTransition =
    motionMode === 'off' ? INSTANT_TRANSITION : { duration: 0.05 };

  const editTransition = tactile
    ? expanded
      ? { duration: 0.18, delay: 0, ease: OPEN_EASE }
      : { duration: 0.14, delay: 0.085, ease: CLOSE_EASE }
    : fallbackTransition;

  const doneTransition = tactile
    ? expanded
      ? { duration: 0.19, delay: 0.075, ease: OPEN_EASE }
      : { duration: 0.14, delay: 0.05, ease: CLOSE_EASE }
    : fallbackTransition;

  const moveTransition = tactile
    ? expanded
      ? { duration: 0.2, delay: 0.14, ease: OPEN_EASE }
      : { duration: 0.14, delay: 0.02, ease: CLOSE_EASE }
    : fallbackTransition;

  const deleteTransition = tactile
    ? expanded
      ? { duration: 0.19, delay: 0.22, ease: OPEN_EASE }
      : { duration: 0.12, delay: 0, ease: CLOSE_EASE }
    : fallbackTransition;

  const hiddenButtonClass = expanded
    ? 'pointer-events-auto'
    : 'pointer-events-none';

  return (
    <div
      role="toolbar"
      aria-label={`Actions for ${linkTitle}`}
      data-dnd-no-drag="true"
      onPointerDown={(event) => event.stopPropagation()}
      onFocus={onFocusWithin}
      onBlur={onBlurWithin}
      className={cn(
        'pointer-events-none absolute right-1.5 top-1.5 z-20 h-7 w-7 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100',
        expanded && 'opacity-100',
      )}
    >
      {/* Stage 1c: Move — slides furthest left, from underneath Done (spec 003) */}
      <Tip label={MOVE_LABELS.button}>
        <motion.button
          type="button"
          initial={false}
          animate={
            expanded
              ? { x: -SLOT_STEP_PX * 3, opacity: 1, scale: 1 }
              : { x: 0, opacity: 0, scale: 0.86 }
          }
          transition={moveTransition}
          // Keyboard users press M on the card instead.
          tabIndex={-1}
          onPointerEnter={onEnterButton}
          onPointerLeave={onLeaveButton}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onCollapse();
            onMove();
          }}
          aria-label={`Move ${linkTitle}`}
          className={cn(
            'absolute right-0 top-0 z-[5] inline-flex h-7 w-7 items-center justify-center rounded-l-control border border-border/85 bg-panel/95 text-fg-muted shadow-md transition-colors hover:bg-card hover:text-fg cursor-pointer will-change-transform',
            hiddenButtonClass,
          )}
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
        </motion.button>
      </Tip>

      {/* Stage 1b: Done — slides furthest left from underneath Edit */}
      <Tip label={checked ? 'Unmark done / bought' : 'Mark as done / bought'}>
        <motion.button
          type="button"
          initial={false}
          animate={
            expanded
              ? { x: -SLOT_STEP_PX * 2, opacity: 1, scale: 1 }
              : { x: 0, opacity: 0, scale: 0.88 }
          }
          transition={doneTransition}
          tabIndex={-1}
          onPointerEnter={onEnterButton}
          onPointerLeave={onLeaveButton}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggleChecked();
          }}
          aria-pressed={checked}
          aria-label={
            checked
              ? `Uncheck ${linkTitle}`
              : `Mark ${linkTitle} as done / bought`
          }
          className={cn(
            'absolute right-0 top-0 z-10 inline-flex h-7 w-7 items-center justify-center border border-border/85 bg-panel/95 shadow-md transition-colors hover:bg-card cursor-pointer will-change-transform',
            checked ? 'text-accent' : 'text-fg-muted hover:text-accent',
            hiddenButtonClass,
          )}
        >
          <Check
            className={cn('h-3.5 w-3.5', checked && 'stroke-[2.8] text-accent')}
          />
        </motion.button>
      </Tip>

      {/* Stage 1a: Edit — slides left directly from underneath Star */}
      <Tip label="Quick edit">
        <motion.button
          type="button"
          initial={false}
          animate={
            expanded
              ? { x: -SLOT_STEP_PX, opacity: 1, scale: 1 }
              : { x: 0, opacity: 0, scale: 0.9 }
          }
          transition={editTransition}
          tabIndex={-1}
          onPointerEnter={onEnterButton}
          onPointerLeave={onLeaveButton}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onEdit();
          }}
          aria-label={`Edit ${linkTitle}`}
          className={cn(
            'absolute right-0 top-0 z-20 inline-flex h-7 w-7 items-center justify-center border border-border/85 bg-panel/95 text-fg-muted shadow-md transition-colors hover:bg-card hover:text-fg cursor-pointer will-change-transform',
            hiddenButtonClass,
          )}
        >
          <Pencil className="h-3.5 w-3.5" />
        </motion.button>
      </Tip>

      {/* Stage 2: Delete — drops straight down under Star once horizontal cascade finishes */}
      <Tip label="Delete link (Undo available)">
        <motion.button
          type="button"
          initial={false}
          animate={
            expanded
              ? { y: SLOT_STEP_PX, opacity: 1, scale: 1 }
              : { y: 0, opacity: 0, scale: 0.88 }
          }
          transition={deleteTransition}
          tabIndex={-1}
          onPointerEnter={onEnterButton}
          onPointerLeave={onLeaveButton}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onCollapse();
            onDelete();
          }}
          aria-label={`Delete ${linkTitle}`}
          className={cn(
            'absolute right-0 top-0 z-10 inline-flex h-7 w-7 items-center justify-center rounded-b-control border border-border/85 bg-panel/95 text-fg-muted shadow-md transition-colors hover:bg-danger/15 hover:text-danger focus-visible:outline-danger/60 cursor-pointer will-change-transform',
            hiddenButtonClass,
          )}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </motion.button>
      </Tip>

      {/* Anchor: Star — always on top (z-30), sole icon visible on initial card hover */}
      <Tip label={starred ? 'Remove star' : 'Star link'}>
        <button
          type="button"
          // Keyboard users press S on the card instead (spec 002).
          tabIndex={-1}
          onPointerEnter={onEnterButton}
          onPointerLeave={onLeaveButton}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggleStar();
          }}
          aria-pressed={starred}
          aria-label={starred ? `Unstar ${linkTitle}` : `Star ${linkTitle}`}
          className={cn(
            'pointer-events-auto relative z-30 inline-flex h-7 w-7 items-center justify-center border border-border/85 bg-panel/95 shadow-md transition-[color,background-color,border-radius] duration-150 hover:bg-card cursor-pointer',
            expanded ? 'rounded-tr-control' : 'rounded-control',
            starred ? 'text-accent' : 'text-fg-muted hover:text-accent',
          )}
        >
          <motion.span
            key={starred ? 'starred' : 'unstarred'}
            initial={tactile && starred ? { scale: 0.55, rotate: -32 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={
              tactile
                ? {
                    type: 'spring',
                    stiffness: 620,
                    damping: 16,
                    mass: 0.55,
                  }
                : fallbackTransition
            }
            className="inline-flex items-center justify-center"
          >
            <Star
              className={cn(
                'h-3.5 w-3.5',
                starred && 'fill-accent text-accent',
              )}
            />
          </motion.span>
        </button>
      </Tip>
    </div>
  );
}
