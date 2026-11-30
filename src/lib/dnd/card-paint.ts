/**
 * Runs `cb` on the first painted frame where the card for `linkId` exists, so
 * drop audio / VFX land in lockstep with the visual card landing.
 * - Existing card (reorder/move): the resting card stays mounted during drag,
 *   so fire on the very next frame as @dnd-kit flips isDragging -> false.
 * - Brand-new card (Open Tab stash): poll up to 15 frames for its first paint.
 */
export function runOnCardPaint(
  linkId: string,
  waitForNewMount: boolean,
  cb: (el: Element | null) => void,
): void {
  if (
    typeof document === 'undefined' ||
    typeof requestAnimationFrame !== 'function'
  ) {
    cb(null);
    return;
  }

  const selector = `[data-link-id="${CSS.escape(linkId)}"]`;

  if (waitForNewMount) {
    let attempts = 0;
    const pollMount = () => {
      const el = document.querySelector(selector);
      if (el && el.getBoundingClientRect().width > 0) {
        cb(el);
        return;
      }
      attempts += 1;
      if (attempts < 15) {
        requestAnimationFrame(pollMount);
      } else {
        cb(null);
      }
    };
    requestAnimationFrame(pollMount);
    return;
  }

  requestAnimationFrame(() => {
    cb(document.querySelector(selector));
  });
}
