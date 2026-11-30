/**
 * Progressive mounting for big card grids (e.g. a 48-tab Save Session): mount
 * a first batch now and the rest over the next frames, so one huge render
 * never blocks running animations (the Open Tabs sweep, deal-in, etc.).
 */
export const REVEAL_BATCH = 12;

/**
 * Card limit to render right after the item count changes.
 * - Small growth or any shrink: show everything at once.
 * - Big jump (more than one batch): show the old count plus one batch.
 */
export function initialRevealLimit(
  previousTotal: number,
  nextTotal: number,
  batch: number = REVEAL_BATCH,
): number {
  if (nextTotal - previousTotal <= batch) return nextTotal;
  return Math.min(nextTotal, previousTotal + batch);
}

/** Next limit on the following frame (never past `total`). */
export function nextRevealLimit(
  currentLimit: number,
  total: number,
  batch: number = REVEAL_BATCH,
): number {
  return Math.min(total, currentLimit + batch);
}
