import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import {
  isArcadeMotion,
  resolveCollectionUnfoldMotion,
} from '@/lib/motion/presets';
import type { MotionMode } from '@/lib/types/stash';
import { cn } from '@/lib/utils/cn';
import { useFxStore } from '@/store/fx-store';
import { useUiStore } from '@/store/ui-store';

interface CollectionMotionShellProps {
  collectionId: string;
  motionMode: MotionMode;
  tintStyle?: CSSProperties;
  hasTint: boolean;
  isDropTarget: boolean;
  children: ReactNode;
}

/**
 * Animates newly created collections (`Save Session` / `Save & Close` /
 * `+ Collection`) unfolding cleanly at the top of the board (`170ms EASE_OUT`,
 * `y: -6 -> 0`, `opacity: 0.45 -> 1`), while staying static on initial page
 * load and Space switches.
 */
export function CollectionMotionShell({
  collectionId,
  motionMode,
  tintStyle,
  hasTint,
  isDropTarget,
  children,
}: CollectionMotionShellProps) {
  const isFresh = useUiStore((s) =>
    s.freshCollectionIds.includes(collectionId),
  );
  const isSlammed = useFxStore((s) => s.slammedCollectionId === collectionId);
  const arcade = isArcadeMotion(motionMode);
  const unfold = resolveCollectionUnfoldMotion(motionMode, isFresh);

  const animate =
    isSlammed && arcade && !isFresh
      ? { scale: [1.02, 0.992, 1], y: [-6, 1.5, 0], opacity: 1 }
      : unfold.animate;
  const transition =
    isSlammed && arcade && !isFresh
      ? { duration: 0.24, ease: [0.2, 0.7, 0.2, 1] as const }
      : unfold.transition;

  return (
    <motion.div
      style={tintStyle}
      initial={unfold.initial}
      animate={animate}
      transition={transition}
      className={cn(
        'space-y-4 rounded-card transition-colors',
        hasTint ? 'stash-collection-tinted p-4' : 'p-1.5 -m-1.5',
        isDropTarget && 'bg-panel/45 ring-1 ring-accent/35',
      )}
    >
      {children}
    </motion.div>
  );
}
