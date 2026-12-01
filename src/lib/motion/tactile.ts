/**
 * Shared Tactile motion foundation — crisp 80–170ms mechanical easing curves,
 * UI chrome transition presets, and the 240ms hover-scan cooldown used across
 * both Tactile and Arcade modes.
 */

export const EASE_OUT = [0.2, 0.7, 0.2, 1] as const;
export const EASE_IN = [0.4, 0, 1, 1] as const;

export const CASCADE_STAGGER_STEP_SEC = 0.025;
export const CASCADE_MAX_STAGGER_INDEX = 12;

export const DEAL_IN_TACTILE_STEP_SEC = 0.028;
export const DEAL_IN_ARCADE_STEP_SEC = 0.038;
export const DEAL_IN_MAX_CARDS = 8;

export const DEFAULT_HOVER_SCAN_COOLDOWN_MS = 240;

export const COLLECTION_UNFOLD_TRANSITION = {
  duration: 0.17,
  ease: EASE_OUT,
} as const;

export const TACTILE_DEAL_IN_TRANSITION = {
  duration: 0.16,
  ease: EASE_OUT,
} as const;

export const ARCADE_DEAL_IN_TRANSITION = {
  duration: 0.2,
  ease: EASE_OUT,
} as const;

export const SETTINGS_TAB_TRANSITION = {
  duration: 0.11,
  ease: EASE_OUT,
} as const;

export const VIEW_SWITCH_TRANSITION = {
  duration: 0.11,
  ease: EASE_OUT,
} as const;

export const REDUCED_SWAP_FADE_TRANSITION = {
  duration: 0.08,
  ease: 'easeOut' as const,
} as const;

export const POPOVER_ENTER_TRANSITION = {
  duration: 0.12,
  ease: EASE_OUT,
} as const;

export const POPOVER_EXIT_TRANSITION = {
  duration: 0.1,
  ease: EASE_IN,
} as const;

export const NOTE_UNFOLD_ENTER_TRANSITION = {
  duration: 0.17,
  ease: EASE_OUT,
} as const;

export const NOTE_UNFOLD_EXIT_TRANSITION = {
  duration: 0.13,
  ease: EASE_IN,
} as const;

/**
 * The note dim layer darkens the whole page, so it fades slower than the note
 * itself and starts soft (ease-in-out): a fast ease-out made it "pop" in.
 */
const SCRIM_EASE = [0.4, 0, 0.2, 1] as const;

export const NOTE_SCRIM_ENTER_TRANSITION = {
  duration: 0.3,
  ease: SCRIM_EASE,
} as const;

export const NOTE_SCRIM_EXIT_TRANSITION = {
  duration: 0.2,
  ease: SCRIM_EASE,
} as const;

/** Reduced motion: still a fade (no movement), only shorter. */
export const NOTE_SCRIM_REDUCED_ENTER_TRANSITION = {
  duration: 0.2,
  ease: SCRIM_EASE,
} as const;

export const CARD_HOVER_TRANSITION = {
  duration: 0.14,
  ease: 'easeOut' as const,
} as const;

export const REDUCED_FADE_IN_TRANSITION = {
  duration: 0.1,
  ease: 'easeOut' as const,
} as const;

export const REDUCED_FADE_OUT_TRANSITION = {
  duration: 0.08,
  ease: 'easeIn' as const,
} as const;

export const TACTILE_SPRING = {
  type: 'spring' as const,
  stiffness: 450,
  damping: 28,
  mass: 0.7,
};

export const TILT_SPRING_CONFIG = {
  stiffness: 320,
  damping: 22,
  mass: 0.5,
};

export const TAG_POP_SPRING = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 24,
  mass: 0.6,
};

export const MODAL_SPRING = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 32,
  mass: 0.75,
};

export const TACTILE_SETTLE_KEYFRAMES = {
  scale: [1.015, 0.995, 1],
  y: [-2, 0.5, 0],
};

export const TACTILE_SETTLE_TRANSITION = {
  duration: 0.18,
  times: [0, 0.45, 1],
  ease: EASE_OUT,
};

/**
 * Computes card-deal cascade delay in seconds (25ms per card, capped at index 12
 * so large collections finish dealing within ~300ms).
 */
export function computeCascadeDelay(
  index: number,
  stepSec = CASCADE_STAGGER_STEP_SEC,
  maxIndex = CASCADE_MAX_STAGGER_INDEX,
): number {
  if (!Number.isFinite(index) || index <= 0) return 0;
  const clampedIndex = Math.min(Math.floor(index), Math.max(0, maxIndex));
  return Number((clampedIndex * stepSec).toFixed(4));
}

/**
 * Resolves directional slide sign (+1 moving right, -1 moving left, 0 same/unknown)
 * when switching between Spaces in the SpaceBar.
 */
export function computeSpaceSlideDirection(
  spaceIds: readonly string[],
  prevSpaceId: string,
  nextSpaceId: string,
): -1 | 0 | 1 {
  if (prevSpaceId === nextSpaceId) return 0;
  const prevIdx = spaceIds.indexOf(prevSpaceId);
  const nextIdx = spaceIds.indexOf(nextSpaceId);
  if (prevIdx < 0 || nextIdx < 0) return 0;
  return nextIdx > prevIdx ? 1 : -1;
}

// ---------------------------------------------------------------------------
// Hover-scan cooldown (240ms window)
// ---------------------------------------------------------------------------

let lastOverlayClosedAt = Number.NEGATIVE_INFINITY;

function readNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * Records that a hover popover or note overlay just closed so moving directly
 * onto an adjacent card within `240ms` skips hover-intent delay & slide lag.
 */
export function markOverlayClosed(now?: number): void {
  lastOverlayClosedAt = typeof now === 'number' ? now : readNow();
}

/**
 * Returns true if another overlay closed within `windowMs` (default 240ms),
 * signalling an active hover-scan across adjacent cards.
 */
export function shouldSkipHoverDelay(
  windowMs = DEFAULT_HOVER_SCAN_COOLDOWN_MS,
  now?: number,
): boolean {
  if (!Number.isFinite(lastOverlayClosedAt)) return false;
  const elapsed =
    (typeof now === 'number' ? now : readNow()) - lastOverlayClosedAt;
  return elapsed >= 0 && elapsed <= windowMs;
}

/** Resets scan cooldown state (primarily for deterministic unit tests). */
export function resetHoverScanCooldown(): void {
  lastOverlayClosedAt = Number.NEGATIVE_INFINITY;
}
