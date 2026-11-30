import { AnimatePresence, motion } from 'motion/react';
import type { MotionMode } from '@/lib/types/stash';

interface DropSparksProps {
  active: boolean;
  /** Enables the Arcade expanding perimeter shockwave ring */
  arcade?: boolean;
  /** Explicit motionMode so Reduced gets a subtle 120ms rim fade & Off stays silent */
  motionMode?: MotionMode;
  /** Compact variant kept for DetailsRow API compatibility */
  compact?: boolean;
  /** Monotonic sequence key so rapid consecutive drops on the same card always replay */
  burstKey?: number;
}

/**
 * Perimeter-only contact ring (zero interior surface fill so card text, domain,
 * and favicon stay 100% crisp on every frame of a drop):
 * - `arcade`: expanding perimeter shockwave (`scale 1 -> 1.06`, `240ms ease-out`)
 *   paired with a thin `1px` inset accent rim pulse (`180ms ease-out`).
 * - `tactile`: crisp stationary rim highlight (`180ms ease-out`, zero expansion).
 * - `reduced`: subtle stationary rim fade (`120ms ease-out`).
 * - `off`: disabled.
 */
export function DropSparks({
  active,
  arcade = false,
  motionMode,
  burstKey = 0,
}: DropSparksProps) {
  const effectiveMode: MotionMode =
    motionMode ?? (arcade ? 'arcade' : 'tactile');

  if (effectiveMode === 'off') return null;

  return (
    <AnimatePresence>
      {active &&
        (effectiveMode === 'arcade' ? (
          <div
            key={`arcade-ring-${burstKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[15]"
          >
            <motion.div
              initial={{ scale: 1, opacity: 0.9 }}
              animate={{ scale: 1.06, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              style={{
                boxShadow:
                  '0 0 0 1px color-mix(in srgb, var(--stash-accent) 60%, transparent), 0 0 14px -3px color-mix(in srgb, var(--stash-accent) 45%, transparent)',
              }}
              className="absolute inset-0 rounded-card border border-accent"
            />
            <motion.div
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              style={{
                boxShadow:
                  'inset 0 0 0 1px color-mix(in srgb, var(--stash-accent) 88%, var(--stash-text) 12%)',
              }}
              className="absolute inset-0 rounded-card"
            />
          </div>
        ) : effectiveMode === 'reduced' ? (
          <motion.div
            key={`reduced-rim-${burstKey}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.55, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            style={{
              boxShadow:
                'inset 0 0 0 1px color-mix(in srgb, var(--stash-accent) 62%, transparent)',
            }}
            className="pointer-events-none absolute inset-0 z-[15] rounded-card"
          />
        ) : (
          <motion.div
            key={`tactile-rim-${burstKey}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.75, 0] }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.18,
              times: [0, 0.25, 1],
              ease: 'easeOut',
            }}
            style={{
              boxShadow:
                'inset 0 0 0 1px color-mix(in srgb, var(--stash-accent) 78%, var(--stash-text) 22%)',
            }}
            className="pointer-events-none absolute inset-0 z-[15] rounded-card"
          />
        ))}
    </AnimatePresence>
  );
}
