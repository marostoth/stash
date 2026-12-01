import { useEffect, useRef } from 'react';

/**
 * For a horizontal strip with a hidden scrollbar (e.g. the Space pills):
 * - a vertical mouse wheel scrolls it sideways while it overflows;
 * - `data-fade-start` / `data-fade-end` are set while more content is hidden
 *   on that side, so CSS can fade the edge as an overflow hint.
 */
export function useHorizontalScrollStrip<T extends HTMLElement>() {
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
    const resizeObserver = new ResizeObserver(updateFades);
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

  return ref;
}
