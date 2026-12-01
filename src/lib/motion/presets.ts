import type { Transition } from 'motion/react';
import type { MotionMode } from '@/lib/types/stash';
import {
  ARCADE_DEAL_IN_TRANSITION,
  CARD_HOVER_TRANSITION,
  COLLECTION_UNFOLD_TRANSITION,
  computeCascadeDelay,
  DEAL_IN_ARCADE_STEP_SEC,
  DEAL_IN_MAX_CARDS,
  DEAL_IN_TACTILE_STEP_SEC,
  NOTE_SCRIM_ENTER_TRANSITION,
  NOTE_SCRIM_EXIT_TRANSITION,
  NOTE_SCRIM_REDUCED_ENTER_TRANSITION,
  NOTE_UNFOLD_ENTER_TRANSITION,
  NOTE_UNFOLD_EXIT_TRANSITION,
  POPOVER_ENTER_TRANSITION,
  POPOVER_EXIT_TRANSITION,
  REDUCED_FADE_IN_TRANSITION,
  REDUCED_FADE_OUT_TRANSITION,
  REDUCED_SWAP_FADE_TRANSITION,
  SETTINGS_TAB_TRANSITION,
  TACTILE_DEAL_IN_TRANSITION,
  VIEW_SWITCH_TRANSITION,
} from './tactile';

export * from './arcade';
export * from './tactile';

/** 0ms transition used to honor Motion: Off on explicit `transition` props. */
export const INSTANT_TRANSITION = { duration: 0 } as const;

/**
 * Explicit `transition` props override `<MotionConfig transition>`, so they
 * must collapse to 0ms themselves when Motion is Off.
 */
export function offSafeTransition(
  mode: MotionMode | undefined,
  transition: Transition,
): Transition {
  return mode === 'off' ? INSTANT_TRANSITION : transition;
}

/** Live motion mode from `<html data-motion>`, for components without a `motionMode` prop. */
export function readDocumentMotionMode(): MotionMode | undefined {
  if (typeof document === 'undefined') return undefined;
  const mode = document.documentElement.dataset.motion;
  return mode === 'off' ||
    mode === 'reduced' ||
    mode === 'tactile' ||
    mode === 'arcade'
    ? mode
    : undefined;
}

export function isArcadeMotion(mode: MotionMode): boolean {
  return mode === 'arcade';
}

export function isTactileMotion(mode: MotionMode): boolean {
  return mode === 'tactile' || mode === 'arcade';
}

export function resolveReducedMotionPolicy(
  mode: MotionMode,
): 'user' | 'always' {
  return isTactileMotion(mode) ? 'user' : 'always';
}

/**
 * Resolves whether 3D foil perspective tilt & specular sheen should activate.
 * Strictly Arcade-only: Tactile cards stay flat (0°) for razor-sharp text.
 */
export function resolveCardFoilEnabled(
  mode: MotionMode,
  fxHoverSheen: boolean,
): boolean {
  return isArcadeMotion(mode) && fxHoverSheen;
}

/**
 * Resolves hover/tap micro-motion for LinkCard across motion modes.
 * Tactile & Arcade share the crisp 140ms ease-out -3px lift (no spring wobble).
 */
export function resolveCardHoverMotion(mode: MotionMode, vaporizing: boolean) {
  const tactile = isTactileMotion(mode);
  return {
    whileHover:
      tactile && !vaporizing
        ? { y: -3, transition: CARD_HOVER_TRANSITION }
        : undefined,
    whileTap: tactile && !vaporizing ? { scale: 0.985 } : undefined,
  };
}

/**
 * Resolves initial enter/deal-in/slam pose for LinkCard and NoteCard.
 * Tactile deal-in stays flat (`y: 4`, zero scale blur); Arcade adds subtle `0.96`
 * lift; Reduced fades cleanly; dropped cards remain visible at `opacity: 1`.
 */
export function resolveCardInitialPose(params: {
  isSettling: boolean;
  arcade: boolean;
  tactile: boolean;
  reduced?: boolean;
  cascadeActive: boolean;
}) {
  const {
    isSettling,
    arcade,
    tactile,
    reduced = false,
    cascadeActive,
  } = params;
  if (isSettling && arcade) return { opacity: 1, scale: 1.055, y: -3 };
  if (cascadeActive && arcade) {
    return { opacity: 0.4, y: 6, scale: 0.96 };
  }
  if (cascadeActive && tactile) {
    return { opacity: 0.4, y: 4 };
  }
  if (cascadeActive && reduced) {
    return { opacity: 0.5 };
  }
  return false as const;
}

/**
 * Row-staggered deal-in transition for freshly created session collections,
 * capped at the first 8 cards (`index <= 7`) so large sessions stay snappy.
 */
export function resolveCardDealInTransition(mode: MotionMode, index: number) {
  const maxIdx = DEAL_IN_MAX_CARDS - 1;
  if (mode === 'arcade') {
    return {
      ...ARCADE_DEAL_IN_TRANSITION,
      delay: computeCascadeDelay(index, DEAL_IN_ARCADE_STEP_SEC, maxIdx),
    };
  }
  if (mode === 'tactile') {
    return {
      ...TACTILE_DEAL_IN_TRANSITION,
      delay: computeCascadeDelay(index, DEAL_IN_TACTILE_STEP_SEC, maxIdx),
    };
  }
  if (mode === 'reduced') {
    return { ...REDUCED_FADE_IN_TRANSITION, delay: 0 };
  }
  return { duration: 0, delay: 0 };
}

/**
 * Unfold motion for newly created collections (`Save Session` / `Save & Close` /
 * `+ Collection`). Never fires on initial page load or Space switches.
 */
export function resolveCollectionUnfoldMotion(
  mode: MotionMode,
  isFresh: boolean,
) {
  if (!isFresh || mode === 'off') {
    return {
      initial: false as const,
      animate: { y: 0, opacity: 1 },
      transition: { duration: 0 },
    };
  }
  if (mode === 'reduced') {
    return {
      initial: { opacity: 0.7 },
      animate: { opacity: 1 },
      transition: REDUCED_FADE_IN_TRANSITION,
    };
  }
  return {
    initial: { y: -6, opacity: 0.45 },
    animate: { y: 0, opacity: 1 },
    transition: COLLECTION_UNFOLD_TRANSITION,
  };
}

/**
 * Non-blocking view/group switch motion (Grid <-> Details, Collection <-> Retailer,
 * and optional horizontal Space slide). Starts at opacity 0.45 (0.7 in Reduced)
 * so frame 1 is immediately painted with zero empty-background blink.
 */
export function resolveViewSwitchMotion(mode: MotionMode, slideX = 0) {
  if (mode === 'off') {
    return {
      initial: false as const,
      animate: { x: 0, y: 0, opacity: 1 },
      transition: { duration: 0 },
    };
  }
  if (mode === 'reduced') {
    return {
      initial: { opacity: 0.7 },
      animate: { opacity: 1 },
      transition: REDUCED_SWAP_FADE_TRANSITION,
    };
  }
  return {
    initial:
      slideX !== 0
        ? { x: slideX, y: 0, opacity: 0.45 }
        : { y: 3, opacity: 0.45 },
    animate: { x: 0, y: 0, opacity: 1 },
    transition: VIEW_SWITCH_TRANSITION,
  };
}

/**
 * Settings tab pane settle (110ms EASE_OUT from opacity 0.45 in Tactile/Arcade,
 * 80ms fade from 0.7 in Reduced, instant in Off) with zero blank frame.
 */
export function resolveSettingsTabMotion(mode: MotionMode) {
  if (mode === 'off') {
    return {
      initial: false as const,
      animate: { y: 0, opacity: 1 },
      transition: { duration: 0 },
    };
  }
  if (mode === 'reduced') {
    return {
      initial: { opacity: 0.7 },
      animate: { opacity: 1 },
      transition: REDUCED_SWAP_FADE_TRANSITION,
    };
  }
  return {
    initial: { y: 3, opacity: 0.45 },
    animate: { y: 0, opacity: 1 },
    transition: SETTINGS_TAB_TRANSITION,
  };
}

/**
 * Zero-scale text popover enter/exit motion (CardNotePopover & LinkPreviewPopover).
 * Purely animates `translateY(±3px) -> 0` + `opacity` over 120ms EASE_OUT / 100ms
 * EASE_IN so text never softens from scaling. Skips enter animation during active
 * 240ms hover-scans.
 */
export function resolveTextPopoverMotion(
  mode: MotionMode,
  offsetY: number,
  skipEnterAnim = false,
) {
  if (mode === 'off') {
    return {
      initial: false as const,
      animate: { y: 0, opacity: 1 },
      exit: { opacity: 0, transition: { duration: 0 } },
      transition: { duration: 0 },
    };
  }
  if (mode === 'reduced') {
    return {
      initial: skipEnterAnim ? false : { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: REDUCED_FADE_OUT_TRANSITION },
      transition: skipEnterAnim ? { duration: 0 } : REDUCED_FADE_IN_TRANSITION,
    };
  }
  return {
    initial: skipEnterAnim ? false : { y: offsetY, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: {
      y: offsetY,
      opacity: 0,
      transition: POPOVER_EXIT_TRANSITION,
    },
    transition: skipEnterAnim ? { duration: 0 } : POPOVER_ENTER_TRANSITION,
  };
}

interface NoteOverlayMotionInput {
  mode: MotionMode;
  restHeight: number;
  targetHeight: number;
  targetDeltaY: number;
  elevatedShadow: string;
  flatShadow: string;
  editing: boolean;
  hiddenForDrag: boolean;
  skipEnterAnim?: boolean;
}

/**
 * Crisp 170ms EASE_OUT open / 130ms EASE_IN close motion for standalone
 * NoteCardOverlay (zero spring creep, zero scale, flat 0° reading surface).
 */
export function resolveNoteOverlayMotion({
  mode,
  restHeight,
  targetHeight,
  targetDeltaY,
  elevatedShadow,
  flatShadow,
  editing,
  hiddenForDrag,
  skipEnterAnim = false,
}: NoteOverlayMotionInput) {
  const isOff = mode === 'off';
  const isReduced = mode === 'reduced';

  const initial = isOff
    ? (false as const)
    : isReduced
      ? {
          y: targetDeltaY,
          height: targetHeight,
          boxShadow: elevatedShadow,
          opacity: skipEnterAnim ? 1 : 0,
        }
      : skipEnterAnim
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
            opacity: 1,
          };

  const openTransition =
    isOff || skipEnterAnim
      ? { duration: 0 }
      : isReduced
        ? REDUCED_FADE_IN_TRANSITION
        : NOTE_UNFOLD_ENTER_TRANSITION;

  const transition = editing
    ? isOff
      ? { duration: 0 }
      : { duration: 0.1, ease: 'easeOut' as const }
    : openTransition;

  const exit = hiddenForDrag
    ? { opacity: 0, transition: { duration: 0 } }
    : isOff
      ? {
          y: 0,
          height: restHeight,
          boxShadow: flatShadow,
          transition: { duration: 0 },
        }
      : isReduced
        ? { opacity: 0, transition: REDUCED_FADE_OUT_TRANSITION }
        : {
            y: 0,
            height: restHeight,
            boxShadow: flatShadow,
            opacity: 1,
            transition: NOTE_UNFOLD_EXIT_TRANSITION,
          };

  return { initial, transition, exit };
}

/**
 * Portaled backdrop scrim fade for note overlays & popovers:
 * 140ms EASE_OUT in / 110ms EASE_IN out in Tactile & Arcade,
 * 80ms fade in Reduced, instant in Off. Skips enter fade when `skipEnterAnim`
 * is active (scan-cooldown hop between adjacent notes).
 */
export function resolveNoteScrimMotion(
  mode: MotionMode,
  skipEnterAnim = false,
) {
  if (mode === 'off') {
    return {
      initial: false as const,
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: { duration: 0 } },
      transition: { duration: 0 },
    };
  }
  if (mode === 'reduced') {
    return {
      initial: skipEnterAnim ? (false as const) : { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: REDUCED_FADE_OUT_TRANSITION },
      transition: skipEnterAnim
        ? { duration: 0 }
        : NOTE_SCRIM_REDUCED_ENTER_TRANSITION,
    };
  }
  return {
    initial: skipEnterAnim ? (false as const) : { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0, transition: NOTE_SCRIM_EXIT_TRANSITION },
    transition: skipEnterAnim ? { duration: 0 } : NOTE_SCRIM_ENTER_TRANSITION,
  };
}
