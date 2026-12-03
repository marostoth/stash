import { useEffect, useLayoutEffect, useRef } from 'react';
import { STRIP_REVEAL_PAD_PX } from '@/config/scroll-strip';

/** The scroll position that brings a pill into view, moving as little as possible. */
export function resolveRevealScrollLeft(
  strip: { scrollLeft: number; clientWidth: number; scrollWidth: number },
  pill: { start: number; end: number },
): number {
  const max = Math.max(0, strip.scrollWidth - strip.clientWidth);
  const showStart = pill.start - STRIP_REVEAL_PAD_PX;
  const showEnd = pill.end + STRIP_REVEAL_PAD_PX - strip.clientWidth;
  // When both edges cannot fit, the start of the pill wins.
  const next = Math.min(showStart, Math.max(showEnd, strip.scrollLeft));
  return Math.min(max, Math.max(0, next));
}

/** Scrolls to the child that holds the `aria-current` button. */
function revealActivePill(strip: HTMLElement): void {
  const pill = Array.from(strip.children).find((child) =>
    child.querySelector('[aria-current="page"]'),
  );
  if (!pill) return;
  const pillRect = pill.getBoundingClientRect();
  const start =
    pillRect.left - strip.getBoundingClientRect().left + strip.scrollLeft;
  const next = resolveRevealScrollLeft(strip, {
    start,
    end: start + pillRect.width,
  });
  if (next !== strip.scrollLeft) strip.scrollLeft = next;
}

/**
 * For a horizontal strip with a hidden scrollbar (e.g. the Space pills):
 * - a vertical mouse wheel scrolls it sideways while it overflows;
 * - `data-fade-start` / `data-fade-end` are set while more content is hidden
 *   on that side, so CSS can fade the edge as an overflow hint;
 * - the active pill comes into view when it changes or the strip is resized.
 */
export function useHorizontalScrollStrip<T extends HTMLElement>(
  activeId: string,
) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const updateFades = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.dataset.fadeStart = String(max > 1 && el.scrollLeft > 1);
      el.dataset.fadeEnd = String(max > 1 && el.scrollLeft < max - 1);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const next = Math.min(max, Math.max(0, el.scrollLeft + event.deltaY));
      // At either end, let the page scroll as usual.
      if (next === el.scrollLeft) return;
      event.preventDefault();
      el.scrollLeft = next;
    };

    updateFades();
    let lastWidth = el.clientWidth;
    const resizeObserver = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        revealActivePill(el);
      }
      updateFades();
    });
    resizeObserver.observe(el);
    for (const child of Array.from(el.children)) resizeObserver.observe(child);
    el.addEventListener('scroll', updateFades, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      resizeObserver.disconnect();
      el.removeEventListener('scroll', updateFades);
      el.removeEventListener('wheel', onWheel);
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the active pill changes
  useLayoutEffect(() => {
    if (ref.current) revealActivePill(ref.current);
  }, [activeId]);

  return ref;
}
