import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import {
  resolveNoteScrimMotion,
  shouldSkipHoverDelay,
} from '@/lib/motion/presets';
import type { MotionMode } from '@/lib/types/stash';

interface NoteBackdropScrimProps {
  open: boolean;
  motionMode: MotionMode;
  /**
   * When true (e.g., gliding between adjacent notes inside the 240ms scan
   * cooldown window), enters immediately at 0ms so the scrim doesn't flash.
   */
  skipEnterAnim?: boolean;
}

/**
 * Lightweight coordinator ensuring at most one `z-40` scrim layer is painted
 * when two note popovers briefly overlap during close-grace / hover-glide
 * handoffs (preventing double-darkened backdrop frames).
 */
const activeScrimOwners: string[] = [];
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) listener();
}

function subscribeScrimOwner(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getLeaderId(): string | null {
  return activeScrimOwners[0] ?? null;
}

/** True when another scrim owner is open/queued besides `id` (read synchronously). */
function hasOtherScrimOwner(id: string): boolean {
  return activeScrimOwners.some((owner) => owner !== id);
}

const INSTANT_EXIT = { opacity: 0, transition: { duration: 0 } } as const;

function registerScrimOwner(id: string): void {
  if (!activeScrimOwners.includes(id)) {
    activeScrimOwners.push(id);
    notifyListeners();
  }
}

function unregisterScrimOwner(id: string): void {
  const idx = activeScrimOwners.indexOf(id);
  if (idx !== -1) {
    activeScrimOwners.splice(idx, 1);
    notifyListeners();
  }
}

/**
 * Shared portaled `z-40` backdrop scrim for note readers, editors, and
 * `CardNotePopover`. Strictly `pointer-events-none` so hover close-grace
 * timers, outside clicks, scrolling, `Escape`, and `@dnd-kit` drags pass
 * through unobstructed while the `z-50` note surface stays crisp on top.
 */
export function NoteBackdropScrim({
  open,
  motionMode,
  skipEnterAnim,
}: NoteBackdropScrimProps) {
  const ownerId = useId();
  const wasQueuedRef = useRef(false);
  const leaderId = useSyncExternalStore(
    subscribeScrimOwner,
    getLeaderId,
    () => null,
  );

  useEffect(() => {
    if (!open) {
      wasQueuedRef.current = false;
      unregisterScrimOwner(ownerId);
      return;
    }
    registerScrimOwner(ownerId);
    return () => {
      wasQueuedRef.current = false;
      unregisterScrimOwner(ownerId);
    };
  }, [open, ownerId]);

  if (typeof document === 'undefined') return null;

  const isLeader = open && leaderId === ownerId;
  const handoffActive = leaderId !== null && leaderId !== ownerId;
  if (open && handoffActive) {
    wasQueuedRef.current = true;
  }
  // Resolved synchronously in the closing render (before our effect
  // unregisters us): if another scrim is waiting to take over, vanish at 0ms
  // so our fade-out never stacks over the successor's opacity: 1.
  const instantExit = handoffActive || (!open && hasOtherScrimOwner(ownerId));
  const effectiveSkipEnter =
    wasQueuedRef.current || (skipEnterAnim ?? shouldSkipHoverDelay());
  const scrimMotion = resolveNoteScrimMotion(motionMode, effectiveSkipEnter);

  return createPortal(
    // `custom` reaches the already-removed child, so the exit choice made in
    // the closing render (not a stale earlier render) is the one that runs.
    <AnimatePresence custom={instantExit}>
      {isLeader && (
        <motion.div
          key="stash-note-backdrop-scrim"
          aria-hidden="true"
          custom={instantExit}
          variants={{
            exit: (instant: boolean) =>
              instant ? INSTANT_EXIT : scrimMotion.exit,
          }}
          initial={scrimMotion.initial}
          animate={scrimMotion.animate}
          exit="exit"
          transition={scrimMotion.transition}
          style={{ backgroundColor: 'var(--stash-note-scrim)' }}
          className="pointer-events-none fixed inset-0 z-40"
        />
      )}
    </AnimatePresence>,
    document.body,
  );
}
