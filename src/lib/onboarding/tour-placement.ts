export interface TourBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Space between the target and its highlight ring. */
export const TOUR_RING_PAD = 8;
const CARD_GAP = 12;
const SCREEN_EDGE = 12;

export function sameTourBox(a: TourBox | null, b: TourBox | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    Math.round(a.top) === Math.round(b.top) &&
    Math.round(a.left) === Math.round(b.left) &&
    Math.round(a.width) === Math.round(b.width) &&
    Math.round(a.height) === Math.round(b.height)
  );
}

/**
 * Where the tour card goes: below the highlighted target when it fits, else
 * above it, else in the middle of the screen. Always kept inside the screen.
 */
export function placeTourCard(
  target: TourBox | null,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
): { top: number; left: number } {
  const maxLeft = Math.max(
    SCREEN_EDGE,
    viewport.width - card.width - SCREEN_EDGE,
  );
  const maxTop = Math.max(
    SCREEN_EDGE,
    viewport.height - card.height - SCREEN_EDGE,
  );
  const clamp = (value: number, max: number) =>
    Math.min(Math.max(value, SCREEN_EDGE), max);

  if (!target) {
    return {
      top: clamp((viewport.height - card.height) / 2, maxTop),
      left: clamp((viewport.width - card.width) / 2, maxLeft),
    };
  }

  const left = clamp(target.left + target.width / 2 - card.width / 2, maxLeft);
  const below = target.top + target.height + TOUR_RING_PAD + CARD_GAP;
  if (below + card.height <= viewport.height - SCREEN_EDGE) {
    return { top: below, left };
  }
  const above = target.top - TOUR_RING_PAD - CARD_GAP - card.height;
  if (above >= SCREEN_EDGE) return { top: above, left };
  return { top: clamp((viewport.height - card.height) / 2, maxTop), left };
}
