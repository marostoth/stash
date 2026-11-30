import { useAnimate } from 'motion/react';
import { useEffect } from 'react';
import {
  ARCADE_CONTAINER_PUNCH_HEAVY,
  ARCADE_CONTAINER_PUNCH_LIGHT,
  ARCADE_CONTAINER_PUNCH_TRANSITION,
} from '@/lib/motion/presets';
import { useFxStore } from '@/store/fx-store';

/**
 * Imperatively fires a tight, downward vertical container punch
 * (`135ms`, `+4px` on card drop / `+5.5px` on bulk actions, `<= ±0.45px` horizontal drift)
 * without ever remounting children. Strictly gated to Arcade mode and suppressed
 * automatically when the OS requests `prefers-reduced-motion`.
 */
export function useContainerShake(enabled: boolean) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const containerShake = useFxStore((s) => s.containerShake);

  useEffect(() => {
    if (!enabled || !containerShake || !scope.current) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const isHeavy = containerShake.intensity === 'heavy';
    void animate(
      scope.current,
      isHeavy ? ARCADE_CONTAINER_PUNCH_HEAVY : ARCADE_CONTAINER_PUNCH_LIGHT,
      ARCADE_CONTAINER_PUNCH_TRANSITION,
    );
  }, [animate, containerShake, enabled, scope]);

  return scope;
}
