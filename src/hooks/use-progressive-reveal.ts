import { useEffect, useState } from 'react';
import {
  initialRevealLimit,
  nextRevealLimit,
} from '@/lib/utils/progressive-reveal';

/**
 * How many of `total` items to render right now. Large jumps (including the
 * first mount of a big collection) are spread over a few animation frames,
 * one batch per frame; small changes apply immediately.
 */
export function useProgressiveReveal(total: number): number {
  const [prevTotal, setPrevTotal] = useState(0);
  const [limit, setLimit] = useState(() => initialRevealLimit(0, total));

  // Adjust during render (React's "store previous props" pattern) so a big
  // jump never paints all items for one frame first.
  let effectiveLimit = limit;
  if (total !== prevTotal) {
    effectiveLimit = initialRevealLimit(Math.min(prevTotal, limit), total);
    setPrevTotal(total);
    setLimit(effectiveLimit);
  }

  useEffect(() => {
    if (limit >= total) return;
    const frame = requestAnimationFrame(() => {
      setLimit((current) => nextRevealLimit(current, total));
    });
    return () => cancelAnimationFrame(frame);
  }, [limit, total]);

  return Math.min(effectiveLimit, total);
}
